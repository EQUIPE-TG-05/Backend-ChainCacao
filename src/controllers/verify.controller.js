// ============================================================
// ChainCacao — src/controllers/verify.controller.js
// Vérification publique — pas d'auth requise
// ============================================================

const verifyService = require('../services/verify.service');
const qrcodeService = require('../services/qrcode.service');
const { success } = require('../utils/response');

/**
 * GET /verify/:lotId
 * Vérification complète d'un lot (public)
 */
async function verifyLot(req, res, next) {
  try {
    const result = await verifyService.verifyLot(req.params.lotId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /verify/:lotId/qr
 * Retourne le QR code en image PNG (pour affichage ou impression)
 */
async function getQRCode(req, res, next) {
  try {
    const buffer = await qrcodeService.generateBufferForLot(req.params.lotId);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
}

module.exports = { verifyLot, getQRCode };