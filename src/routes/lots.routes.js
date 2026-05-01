const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { createLotSchema, transferLotSchema } = require('../models/schemas');
const lotsController = require('../controllers/lots.controller');

router.use(authenticate);

router.get('/', lotsController.getLots);

router.post(
  '/',
  authorize('AGRICULTEUR', 'COOPERATIVE', 'ADMIN'),
  validate(createLotSchema),
  lotsController.createLot
);

router.get('/:lotId', lotsController.getLot);

router.post(
  '/:lotId/transfer',
  validate(transferLotSchema),
  lotsController.transferLot
);

module.exports = router;