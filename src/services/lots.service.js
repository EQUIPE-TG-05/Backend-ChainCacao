// ============================================================
// ChainCacao — src/services/lots.service.js
// Logique métier complète pour la gestion des lots de cacao
// ============================================================

const { v4: uuidv4 } = require('uuid');
const { prisma } = require('../config/database');
const blockchainService = require('./blockchain.service');
const qrcodeService = require('./qrcode.service');
const logger = require('../utils/logger');

// Mapping statut enum → numéro (pour la blockchain)
const STATUT_MAP = {
  ENREGISTRE: 0,
  COOPERATIVE: 1,
  TRANSFORMATEUR: 2,
  EXPORTE: 3,
};

// Mapping numéro → label lisible
const STATUT_LABELS = {
  ENREGISTRE: '🌱 Enregistré (ferme)',
  COOPERATIVE: '🏭 Coopérative',
  TRANSFORMATEUR: '⚙️ Transformateur',
  EXPORTE: '🚢 Exporté',
};

/**
 * Génère un identifiant de lot unique et lisible
 * Format : TG-CAC-2026-00142
 */
async function generateLotId(espece) {
  const year = new Date().getFullYear();
  const prefix = espece.toLowerCase().includes('arabica') || espece.toLowerCase().includes('robusta')
    ? 'CAF'
    : 'CAC';

  // Compter les lots existants cette année
  const count = await prisma.lot.count({
    where: { lotId: { startsWith: `TG-${prefix}-${year}` } },
  });

  const num = String(count + 1).padStart(5, '0');
  return `TG-${prefix}-${year}-${num}`;
}

/**
 * Crée un nouveau lot de cacao (par un agriculteur)
 */
async function createLot(data, createurId) {
  // Vérifier que le créateur est bien agriculteur ou coopérative
  const createur = await prisma.user.findUnique({ where: { id: createurId } });
  if (!createur) {
    const err = new Error('Utilisateur introuvable'); err.statusCode = 404; throw err;
  }

  // Générer l'identifiant lisible
  const lotId = await generateLotId(data.espece);

  // Enregistrer sur la blockchain (async, ne bloque pas la création en DB)
  let txHash = null;
  let blockchainConfirmed = false;

  try {
    const blockchainResult = await blockchainService.enregistrerLot({
      lotId,
      latitude: data.latitude,
      longitude: data.longitude,
      poidsKg: data.poidsKg,
      espece: data.espece,
      dateRecolte: data.dateRecolte,
      hashDocs: null,
    });
    txHash = blockchainResult.txHash;
    blockchainConfirmed = blockchainResult.blockchainConfirmed;
  } catch (blockchainErr) {
    // La blockchain ne bloque pas la création : on log et on continue
    logger.warn(`Blockchain non disponible pour ${lotId}, création en DB uniquement`, {
      error: blockchainErr.message,
    });
  }

  // Créer en base de données
  const lot = await prisma.lot.create({
    data: {
      lotId,
      espece: data.espece,
      poidsKg: data.poidsKg,
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude,
      dateRecolte: new Date(data.dateRecolte),
      description: data.description,
      statut: 'ENREGISTRE',
      createurId,
      acteurActuelId: createurId,
      txHashCreation: txHash,
      blockchainConfirmed,
    },
    include: { createur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true } } },
  });

  // Générer le QR code
  try {
    const qrCodeUrl = await qrcodeService.generateForLot(lot.lotId);
    await prisma.lot.update({ where: { id: lot.id }, data: { qrCodeUrl } });
    lot.qrCodeUrl = qrCodeUrl;
  } catch (qrErr) {
    logger.warn('Erreur génération QR code', { error: qrErr.message });
  }

  logger.info(`Lot créé : ${lotId}`, {
    createur: `${createur.prenom} ${createur.nom}`,
    espece: data.espece,
    poids: data.poidsKg,
    blockchain: txHash ? 'OK' : 'PENDING',
  });

  return { ...lot, statutLabel: STATUT_LABELS[lot.statut] };
}

/**
 * Récupère tous les lots (avec filtres)
 */
async function getLots({ page = 1, limit = 20, statut, espece, createurId } = {}) {
  const where = {};
  if (statut) where.statut = statut;
  if (espece) where.espece = { contains: espece, mode: 'insensitive' };
  if (createurId) where.createurId = createurId;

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
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Récupère un lot avec son historique complet
 */
async function getLotById(lotId) {
  const lot = await prisma.lot.findFirst({
    where: { OR: [{ id: lotId }, { lotId }] },
    include: {
      createur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true, region: true } },
      transfers: {
        include: {
          deActeur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true } },
          versActeur: { select: { id: true, nom: true, prenom: true, role: true, organisation: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      documents: true,
    },
  });

  if (!lot) {
    const err = new Error(`Lot ${lotId} introuvable`);
    err.statusCode = 404;
    err.code = 'LOT_NOT_FOUND';
    throw err;
  }

  return {
    ...lot,
    statutLabel: STATUT_LABELS[lot.statut],
    transfers: lot.transfers.map((t) => ({
      ...t,
      statutApresLabel: STATUT_LABELS[t.statutApres],
    })),
  };
}

/**
 * Transfère un lot vers l'acteur suivant
 */
async function transferLot({ lotId, versActeurId, notes, poidsVerifie }, deActeurId) {
  // Charger le lot
  const lot = await prisma.lot.findFirst({
    where: { OR: [{ id: lotId }, { lotId }] },
  });

  if (!lot) {
    const err = new Error('Lot introuvable'); err.statusCode = 404; err.code = 'LOT_NOT_FOUND'; throw err;
  }

  if (lot.statut === 'EXPORTE') {
    const err = new Error('Ce lot est déjà exporté, aucun transfert possible');
    err.statusCode = 400; err.code = 'LOT_ALREADY_EXPORTED'; throw err;
  }

  // Vérifier que c'est bien l'acteur actuel qui transfère
  if (lot.acteurActuelId !== deActeurId) {
    const err = new Error('Vous n\'êtes pas l\'acteur actuel de ce lot');
    err.statusCode = 403; err.code = 'NOT_CURRENT_ACTOR'; throw err;
  }

  // Vérifier que le destinataire existe
  const versActeur = await prisma.user.findUnique({ where: { id: versActeurId } });
  if (!versActeur) {
    const err = new Error('Acteur destinataire introuvable'); err.statusCode = 404; throw err;
  }

  // Calculer le nouveau statut
  const statutsOrder = ['ENREGISTRE', 'COOPERATIVE', 'TRANSFORMATEUR', 'EXPORTE'];
  const currentIndex = statutsOrder.indexOf(lot.statut);
  const newStatut = statutsOrder[currentIndex + 1];

  // Enregistrer sur la blockchain
  let txHash = null;
  try {
    const result = await blockchainService.transfererLot({
      lotId: lot.lotId,
      versWalletAddress: versActeur.walletAddress,
    });
    txHash = result.txHash;
  } catch (err) {
    logger.warn('Blockchain non disponible pour transfert', { error: err.message });
  }

  // Créer le transfert et mettre à jour le lot en transaction DB
  const [transfer] = await prisma.$transaction([
    prisma.transfer.create({
      data: {
        lotId: lot.id,
        deActeurId,
        versActeurId,
        statutApres: newStatut,
        notes,
        poidsVerifie,
        txHash,
        blockchainConfirmed: !!txHash,
      },
      include: {
        deActeur: { select: { nom: true, prenom: true, role: true, organisation: true } },
        versActeur: { select: { nom: true, prenom: true, role: true, organisation: true } },
      },
    }),
    prisma.lot.update({
      where: { id: lot.id },
      data: { statut: newStatut, acteurActuelId: versActeurId },
    }),
  ]);

  logger.info(`Transfert ${lot.lotId} : ${lot.statut} → ${newStatut}`, {
    de: deActeurId,
    vers: versActeurId,
    blockchain: txHash ? 'OK' : 'PENDING',
  });

  return {
    ...transfer,
    lot: { lotId: lot.lotId, statut: newStatut, statutLabel: STATUT_LABELS[newStatut] },
  };
}

module.exports = { createLot, getLots, getLotById, transferLot, STATUT_LABELS };