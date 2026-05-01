// src/routes/verify.routes.js
// Routes publiques — aucun token requis
const router = require('express').Router();
const verifyController = require('../controllers/verify.controller');

// GET /api/v1/verify/:lotId — Vérification complète d'un lot (public)
router.get('/:lotId', verifyController.verifyLot);

// GET /api/v1/verify/:lotId/qr — QR code PNG (public)
router.get('/:lotId/qr', verifyController.getQRCode);

module.exports = router;