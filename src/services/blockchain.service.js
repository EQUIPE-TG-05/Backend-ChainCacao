// ============================================================
// ChainCacao — src/services/blockchain.service.js
// Interface avec Ethereum Sepolia testnet via ethers.js
// MODE MOCK : simule la blockchain en local (démo sans ETH)
// MODE LIVE : vraie blockchain Sepolia (avec clé privée + Infura)
// ============================================================

const crypto = require('crypto');
const env = require('../config/env');
const logger = require('../utils/logger');

// ABI minimal du smart contract ChainCacao
const CONTRACT_ABI = [
  'function enregistrerLot(string memory _lotId, int256 _lat, int256 _lng, uint256 _poids, string memory _espece, uint256 _dateRecolte, bytes32 _hashDocs) public',
  'function transfererLot(string memory _lotId, address _vers) public',
  'function getLot(string memory _lotId) public view returns (tuple(string lotId, int256 latitude, int256 longitude, uint256 poidsKg, string espece, uint256 dateRecolte, address agriculteur, uint8 statut, bytes32 hashDocs, uint256 timestamp) lot, address[] historique)',
  'event LotEnregistre(string lotId, address agriculteur, uint256 timestamp)',
  'event LotTransfere(string lotId, address de, address vers, uint8 nouveauStatut)',
];

// ── MOCK (mode démo sans blockchain réelle) ──────────────────

// Simule un hash de transaction blockchain réaliste
function mockTxHash() {
  return '0x' + crypto.randomBytes(32).toString('hex');
}

// Simule un délai blockchain (1-3 secondes)
function mockDelay() {
  return new Promise((r) => setTimeout(r, 1000 + Math.random() * 2000));
}

const mockStorage = new Map(); // stockage en mémoire pour le mock

// ── LIVE (vraie blockchain Sepolia) ─────────────────────────

let provider = null;
let wallet = null;
let contract = null;

async function initLiveBlockchain() {
  try {
    const { ethers } = require('ethers');

    const rpcUrl = env.ALCHEMY_API_KEY
      ? `https://eth-sepolia.g.alchemy.com/v2/${env.ALCHEMY_API_KEY}`
      : `https://sepolia.infura.io/v3/${env.INFURA_API_KEY}`;

    provider = new ethers.JsonRpcProvider(rpcUrl);
    wallet = new ethers.Wallet(env.BLOCKCHAIN_PRIVATE_KEY, provider);
    contract = new ethers.Contract(env.CONTRACT_ADDRESS, CONTRACT_ABI, wallet);

    logger.info('✅ Blockchain Sepolia connectée', {
      wallet: wallet.address,
      contract: env.CONTRACT_ADDRESS,
    });
  } catch (err) {
    logger.error('❌ Impossible de connecter la blockchain', { error: err.message });
    throw err;
  }
}

// ── API publique du service ──────────────────────────────────

/**
 * Enregistre un lot sur la blockchain
 * @returns { txHash, blockchainConfirmed }
 */
async function enregistrerLot({ lotId, latitude, longitude, poidsKg, espece, dateRecolte, hashDocs }) {
  if (env.BLOCKCHAIN_MODE === 'mock') {
    logger.info(`[MOCK] Enregistrement lot ${lotId} sur blockchain`);
    await mockDelay();
    const txHash = mockTxHash();
    mockStorage.set(lotId, { lotId, latitude, longitude, poidsKg, espece, dateRecolte, hashDocs, statut: 0, historique: [] });
    return { txHash, blockchainConfirmed: true, mode: 'mock' };
  }

  // MODE LIVE
  try {
    const { ethers } = require('ethers');
    const lat = Math.round(latitude * 1e6);
    const lng = Math.round(longitude * 1e6);
    const poids = Math.round(poidsKg);
    const dateTs = Math.floor(new Date(dateRecolte).getTime() / 1000);
    const hashBytes = hashDocs
      ? ethers.hexlify(ethers.toUtf8Bytes(hashDocs)).padEnd(66, '0').slice(0, 66)
      : ethers.ZeroHash;

    const tx = await contract.enregistrerLot(lotId, lat, lng, poids, espece, dateTs, hashBytes);
    logger.info(`[LIVE] Tx envoyée : ${tx.hash}`);

    const receipt = await tx.wait(1); // attendre 1 confirmation
    logger.info(`[LIVE] Lot ${lotId} confirmé en bloc ${receipt.blockNumber}`);

    return { txHash: tx.hash, blockchainConfirmed: true, mode: 'live' };
  } catch (err) {
    logger.error('Erreur blockchain enregistrerLot', { error: err.message });
    throw err;
  }
}

/**
 * Transfère un lot à l'acteur suivant sur la blockchain
 */
async function transfererLot({ lotId, versWalletAddress }) {
  if (env.BLOCKCHAIN_MODE === 'mock') {
    logger.info(`[MOCK] Transfert lot ${lotId}`);
    await mockDelay();
    return { txHash: mockTxHash(), blockchainConfirmed: true, mode: 'mock' };
  }

  // MODE LIVE
  try {
    const { ethers } = require('ethers');
    const versAddress = versWalletAddress || ethers.ZeroAddress;
    const tx = await contract.transfererLot(lotId, versAddress);
    const receipt = await tx.wait(1);
    return { txHash: tx.hash, blockchainConfirmed: true, mode: 'live' };
  } catch (err) {
    logger.error('Erreur blockchain transfererLot', { error: err.message });
    throw err;
  }
}

/**
 * Lit un lot directement depuis la blockchain (vérification publique)
 */
async function getLotFromBlockchain(lotId) {
  if (env.BLOCKCHAIN_MODE === 'mock') {
    const data = mockStorage.get(lotId);
    if (!data) return null;
    return {
      ...data,
      source: 'mock',
      message: 'Mode démonstration — données simulées (non enregistrées sur Ethereum)',
    };
  }

  // MODE LIVE
  try {
    const [lot, historique] = await contract.getLot(lotId);
    if (!lot.lotId || lot.lotId === '') return null;

    return {
      lotId: lot.lotId,
      latitude: Number(lot.latitude) / 1e6,
      longitude: Number(lot.longitude) / 1e6,
      poidsKg: Number(lot.poidsKg),
      espece: lot.espece,
      dateRecolte: new Date(Number(lot.dateRecolte) * 1000),
      agriculteur: lot.agriculteur,
      statut: Number(lot.statut),
      timestamp: new Date(Number(lot.timestamp) * 1000),
      historique,
      source: 'blockchain',
    };
  } catch (err) {
    logger.error('Erreur blockchain getLot', { error: err.message });
    return null;
  }
}

/**
 * Génère un hash SHA-256 d'un document (pour stocker on-chain)
 */
function hashDocument(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Initialise la connexion blockchain au démarrage
 */
async function init() {
  if (env.BLOCKCHAIN_MODE === 'mock') {
    logger.info('🔶 Blockchain en mode MOCK (démonstration)');
    logger.info('   → Passez BLOCKCHAIN_MODE=live pour la vraie Sepolia');
    return;
  }

  if (!env.BLOCKCHAIN_PRIVATE_KEY || !env.CONTRACT_ADDRESS) {
    logger.warn('⚠️  Variables blockchain manquantes, passage en mode mock');
    env.BLOCKCHAIN_MODE = 'mock';
    return;
  }

  await initLiveBlockchain();
}

module.exports = { init, enregistrerLot, transfererLot, getLotFromBlockchain, hashDocument };