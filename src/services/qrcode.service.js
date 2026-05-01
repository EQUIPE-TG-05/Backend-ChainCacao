// ============================================================
// ChainCacao — src/services/qrcode.service.js
// Génération des QR codes pour chaque lot
// ============================================================

const QRCode = require('qrcode');
const env = require('../config/env');

const BASE_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

/**
 * Génère un QR code en base64 pour un lot
 * Le QR code pointe vers la page de vérification publique
 * @returns {string} Data URL base64 de l'image PNG
 */
async function generateForLot(lotId) {
  const verifyUrl = `${BASE_URL}/verify/${lotId}`;

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    errorCorrectionLevel: 'H',     // haute correction (résistant aux dommages physiques)
    type: 'image/png',
    width: 300,
    margin: 2,
    color: {
      dark: '#1a1a1a',             // brun foncé (évocation cacao)
      light: '#ffffff',
    },
  });

  return qrDataUrl;
}

/**
 * Génère un QR code en buffer PNG (pour insertion dans un PDF)
 */
async function generateBufferForLot(lotId) {
  const verifyUrl = `${BASE_URL}/verify/${lotId}`;
  return QRCode.toBuffer(verifyUrl, {
    errorCorrectionLevel: 'H',
    width: 400,
    margin: 2,
  });
}

/**
 * Génère le texte brut de l'URL de vérification
 */
function getVerifyUrl(lotId) {
  return `${BASE_URL}/verify/${lotId}`;
}

module.exports = { generateForLot, generateBufferForLot, getVerifyUrl };