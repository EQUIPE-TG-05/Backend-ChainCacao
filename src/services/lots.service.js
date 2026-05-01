const { v4: uuidv4 } = require('uuid');
const { prisma } = require('../config/database');
const blockchainService = require('./blockchain.service');
const qrcodeService = require('./qrcode.service');
const logger = require('../utils/logger');

const STATUT_LABELS = {
  ENREGISTRE:    '🌱 Enregistré (ferme)',
  COOPERATIVE:   '🏭 Coopérative',
  TRANSFORMATEUR:'⚙️ Transformateur',
  EXPORTE:       '🚢 Exporté',
};

// ─── Filtre selon le rôle ────────────────────────────────────
function buildLotFilter(user) {
  switch (user.role) {
    case 'AGRICULTEUR':
      return { createurId: user.id };

    case 'COOPERATIVE':
    case 'TRANSFORMATEUR':
    case 'EXPORTATEUR':
      // Voit les lots où il est acteur actuel OU qu'il a créés
      // OU dans lesquels il apparaît dans l'historique des transferts
      return {
        OR: [
          { acteurActuelId: user.id },
          { createurId: user.id },
          { transfers: { some: { versActeurId: user.id } } },
        ],
      };

    case 'ADMIN':
      return {};

    default:
      return { createurId: user.id };
  }
}

// ─── Génère l'identifiant lisible ────────────────────────────
async function generateLotId(espece) {
  const year = new Date().getFullYear();
  const prefix = espece.toLowerCase().includes('arabica') ||
                 espece.toLowerCase().includes('robusta') ? 'CAF' : 'CAC';
  const count = await prisma.lot.count({
    where: { lotId: { startsWith: `TG-${prefix}-${year}` } },
  });
  return `TG-${prefix}-${year}-${String(count + 1).padStart(5, '0')}`;
}

// ─── Créer un lot ─────────────────────────────────────────────
async function createLot(data, createurId) {
  const createur = await prisma.user.findUnique({ where: { id: createurId } });
  if (!createur) {
    const err = new Error('Utilisateur introuvable'); err.statusCode = 404; throw err;
  }

  const lotId = await generateLotId(data.espece);

  let txHash = null, blockchainConfirmed = false;
  try {
    const result = await blockchainService.enregistrerLot({
      lotId, latitude: data.latitude, longitude: data.longitude,
      poidsKg: data.poidsKg, espece: data.espece,
      dateRecolte: data.dateRecolte, hashDocs: null,
    });
    txHash = result.txHash;
    blockchainConfirmed = result.blockchainConfirmed;
  } catch (e) {
    logger.warn(`Blockchain indisponible pour ${lotId}`, { error: e.message });
  }

  const lot = await prisma.lot.create({
    data: {
      lotId, espece: data.espece, poidsKg: data.poidsKg,
      latitude: data.latitude, longitude: data.longitude,
      altitude: data.altitude, dateRecolte: new Date(data.dateRecolte),
      description: data.description, statut: 'ENREGISTRE',
      createurId, acteurActuelId: createurId,
      txHashCreation: txHash, blockchainConfirmed,
    },
    include: {
      createur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true } },
    },
  });

  try {
    const qrCodeUrl = await qrcodeService.generateForLot(lot.lotId);
    await prisma.lot.update({ where: { id: lot.id }, data: { qrCodeUrl } });
    lot.qrCodeUrl = qrCodeUrl;
  } catch (e) {
    logger.warn('Erreur QR code', { error: e.message });
  }

  logger.info(`Lot créé : ${lotId}`, { blockchain: txHash ? 'OK' : 'PENDING' });
  return { ...lot, statutLabel: STATUT_LABELS[lot.statut] };
}

// ─── Lister les lots (filtrés par rôle) ──────────────────────
async function getLots(user, { page = 1, limit = 20, statut, espece } = {}) {
  const where = {
    ...buildLotFilter(user),
    ...(statut && { statut }),
    ...(espece && { espece: { contains: espece, mode: 'insensitive' } }),
  };

  const [lots, total] = await Promise.all([
    prisma.lot.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        createur: { select: { id: true, nom: true, prenom: true, organisation: true } },
        _count: { select: { transfers: true } },
      },
    }),
    prisma.lot.count({ where }),
  ]);

  return {
    lots: lots.map((l) => ({ ...l, statutLabel: STATUT_LABELS[l.statut] })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

// ─── Détail d'un lot ──────────────────────────────────────────
async function getLotById(lotId) {
  const lot = await prisma.lot.findFirst({
    where: { OR: [{ id: lotId }, { lotId }] },
    include: {
      createur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true, region: true } },
      transfers: {
        include: {
          deActeur:   { select: { id: true, nom: true, prenom: true, role: true, organisation: true } },
          versActeur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      documents: true,
    },
  });

  if (!lot) {
    const err = new Error(`Lot ${lotId} introuvable`);
    err.statusCode = 404; err.code = 'LOT_NOT_FOUND'; throw err;
  }

  return {
    ...lot,
    statutLabel: STATUT_LABELS[lot.statut],
    transfers: lot.transfers.map((t) => ({
      ...t, statutApresLabel: STATUT_LABELS[t.statutApres],
    })),
  };
}

// ─── Transférer un lot ────────────────────────────────────────
async function transferLot({ lotId, versActeurId, notes, poidsVerifie }, deActeurId) {
  const lot = await prisma.lot.findFirst({ where: { OR: [{ id: lotId }, { lotId }] } });

  if (!lot) {
    const err = new Error('Lot introuvable'); err.statusCode = 404; err.code = 'LOT_NOT_FOUND'; throw err;
  }
  if (lot.statut === 'EXPORTE') {
    const err = new Error('Lot déjà exporté'); err.statusCode = 400; err.code = 'LOT_ALREADY_EXPORTED'; throw err;
  }
  if (lot.acteurActuelId !== deActeurId) {
    const err = new Error("Vous n'êtes pas l'acteur actuel de ce lot");
    err.statusCode = 403; err.code = 'NOT_CURRENT_ACTOR'; throw err;
  }

  const versActeur = await prisma.user.findUnique({ where: { id: versActeurId } });
  if (!versActeur) {
    const err = new Error('Acteur destinataire introuvable'); err.statusCode = 404; throw err;
  }

  const statutsOrder = ['ENREGISTRE', 'COOPERATIVE', 'TRANSFORMATEUR', 'EXPORTE'];
  const newStatut = statutsOrder[statutsOrder.indexOf(lot.statut) + 1];

  let txHash = null;
  try {
    const result = await blockchainService.transfererLot({
      lotId: lot.lotId, versWalletAddress: versActeur.walletAddress,
    });
    txHash = result.txHash;
  } catch (e) {
    logger.warn('Blockchain indisponible pour transfert', { error: e.message });
  }

  const [transfer] = await prisma.$transaction([
    prisma.transfer.create({
      data: {
        lotId: lot.id, deActeurId, versActeurId,
        statutApres: newStatut, notes, poidsVerifie,
        txHash, blockchainConfirmed: !!txHash,
      },
      include: {
        deActeur:   { select: { nom: true, prenom: true, role: true, organisation: true } },
        versActeur: { select: { nom: true, prenom: true, role: true, organisation: true } },
      },
    }),
    prisma.lot.update({
      where: { id: lot.id },
      data: { statut: newStatut, acteurActuelId: versActeurId },
    }),
  ]);

  logger.info(`Transfert ${lot.lotId} : ${lot.statut} → ${newStatut}`, {
    blockchain: txHash ? 'OK' : 'PENDING',
  });

  return {
    ...transfer,
    lot: { lotId: lot.lotId, statut: newStatut, statutLabel: STATUT_LABELS[newStatut] },
  };
}

module.exports = { createLot, getLots, getLotById, transferLot, STATUT_LABELS };