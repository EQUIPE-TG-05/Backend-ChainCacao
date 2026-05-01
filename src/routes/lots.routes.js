// src/routes/lots.routes.js
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { createLotSchema, transferLotSchema } = require('../models/schemas');
const lotsController = require('../controllers/lots.controller');

// Toutes les routes lots nécessitent une authentification
router.use(authenticate);

// GET /api/v1/lots — Liste des lots
router.get('/', lotsController.getLots);

// POST /api/v1/lots — Créer un lot (agriculteur, coopérative ou admin)
router.post(
  '/',
  authorize('AGRICULTEUR', 'COOPERATIVE', 'ADMIN'),
  validate(createLotSchema),
  lotsController.createLot
);

// GET /api/v1/lots/:lotId — Détail d'un lot
router.get('/:lotId', lotsController.getLot);

// POST /api/v1/lots/:lotId/transfer — Transférer un lot
router.post(
  '/:lotId/transfer',
  validate(transferLotSchema),
  lotsController.transferLot
);

module.exports = router;