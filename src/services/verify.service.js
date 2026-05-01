// ============================================================
// ChainCacao — src/services/verify.service.js
// Vérification publique d'un lot (no auth required)
// Croise données DB + données blockchain
// ============================================================

const { prisma } = require('../config/database');
const blockchainService = require('./blockchain.service');
const { STATUT_LABELS } = require('./lots.service');

/**
 * Vérification complète d'un lot par son lotId (ex: TG-CAC-2026-00001)
 * Accessible publiquement — utilisé par la page de vérification QR
 */
async function verifyLot(lotId) {
  // Données off-chain (PostgreSQL)
  const lot = await prisma.lot.findFirst({
    where: { OR: [{ lotId }, { id: lotId }] },
    include: {
      createur: {
        select: { nom: true, prenom: true, organisation: true, region: true },
      },
      transfers: {
        include: {
          deActeur: { select: { nom: true, prenom: true, role: true, organisation: true } },
          versActeur: { select: { nom: true, prenom: true, role: true, organisation: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      documents: {
        select: { nom: true, type: true, sha256: true, createdAt: true },
      },
    },
  });

  if (!lot) {
    const err = new Error(`Lot "${lotId}" introuvable. Vérifiez l'identifiant.`);
    err.statusCode = 404;
    err.code = 'LOT_NOT_FOUND';
    throw err;
  }

  // Données on-chain (blockchain)
  let blockchainData = null;
  let blockchainStatus = 'pending';

  try {
    blockchainData = await blockchainService.getLotFromBlockchain(lot.lotId);
    blockchainStatus = blockchainData ? 'confirmed' : 'not_found';
  } catch (err) {
    blockchainStatus = 'error';
  }

  // Construire la timeline complète du lot
  const timeline = buildTimeline(lot);

  // Calculer le score de traçabilité (0-100)
  const traceabilityScore = calculateScore(lot, blockchainData);

  return {
    lot: {
      lotId: lot.lotId,
      espece: lot.espece,
      poidsKg: lot.poidsKg,
      latitude: lot.latitude,
      longitude: lot.longitude,
      altitude: lot.altitude,
      dateRecolte: lot.dateRecolte,
      statut: lot.statut,
      statutLabel: STATUT_LABELS[lot.statut],
      description: lot.description,
      enregistreLe: lot.createdAt,
      qrCodeUrl: lot.qrCodeUrl,
    },
    origine: {
      agriculteur: `${lot.createur.prenom} ${lot.createur.nom}`,
      organisation: lot.createur.organisation,
      region: lot.createur.region,
    },
    blockchain: {
      status: blockchainStatus,
      txHashCreation: lot.txHashCreation,
      confirmed: lot.blockchainConfirmed,
      onChainData: blockchainData,
      message: getBlockchainMessage(blockchainStatus),
    },
    timeline,
    documents: lot.documents,
    traceabilityScore,
    eudrCompliance: {
      hasGPS: !!(lot.latitude && lot.longitude),
      hasDateRecolte: !!lot.dateRecolte,
      hasOrigin: !!lot.createur.organisation,
      hasBlockchainProof: lot.blockchainConfirmed,
      isCompliant: lot.blockchainConfirmed && !!(lot.latitude && lot.longitude && lot.dateRecolte),
    },
  };
}

// ── Utilitaires privés ────────────────────────────────────────

function buildTimeline(lot) {
  const events = [
    {
      etape: 'ENREGISTREMENT',
      date: lot.createdAt,
      acteur: `${lot.createur.prenom} ${lot.createur.nom}`,
      organisation: lot.createur.organisation,
      role: 'AGRICULTEUR',
      description: `Lot enregistré — ${lot.poidsKg} kg de ${lot.espece}`,
      txHash: lot.txHashCreation,
      blockchainConfirmed: lot.blockchainConfirmed,
    },
    ...lot.transfers.map((t) => ({
      etape: t.statutApres,
      date: t.createdAt,
      acteur: `${t.versActeur.prenom} ${t.versActeur.nom}`,
      organisation: t.versActeur.organisation,
      role: t.versActeur.role,
      description: t.notes || `Transfert vers ${t.versActeur.organisation || t.versActeur.nom}`,
      poidsVerifie: t.poidsVerifie,
      txHash: t.txHash,
      blockchainConfirmed: t.blockchainConfirmed,
    })),
  ];

  return events;
}

function calculateScore(lot, blockchainData) {
  let score = 0;
  if (lot.lotId) score += 15;
  if (lot.latitude && lot.longitude) score += 20;       // GPS = EUDR
  if (lot.dateRecolte) score += 15;                     // Date = EUDR
  if (lot.createur.organisation) score += 10;
  if (lot.blockchainConfirmed) score += 25;             // Preuve blockchain
  if (lot.transfers.length > 0) score += 10;            // Au moins 1 transfert tracé
  if (lot.documents.length > 0) score += 5;             // Documents joints
  return Math.min(score, 100);
}

function getBlockchainMessage(status) {
  const messages = {
    confirmed: '✅ Données vérifiées sur la blockchain Ethereum Sepolia',
    not_found: '⚠️ Lot non trouvé sur la blockchain (peut être en cours de confirmation)',
    pending: '⏳ Confirmation blockchain en cours...',
    error: '❌ Impossible de contacter la blockchain (vérifiez la connexion)',
  };
  return messages[status] || messages.error;
}

module.exports = { verifyLot };