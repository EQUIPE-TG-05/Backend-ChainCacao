// ============================================================
// ChainCacao — src/controllers/lots.controller.js
// ============================================================

const lotsService = require('../services/lots.service');
const { success, created } = require('../utils/response');

async function createLot(req, res, next) {
  try {
    const lot = await lotsService.createLot(req.body, req.user.id);
    return created(res, lot, `Lot ${lot.lotId} enregistré avec succès`);
  } catch (err) {
    next(err);
  }
}

async function getLots(req, res, next) {
  try {
    const { page, limit, statut, espece } = req.query;

    // Si agriculteur ou cooperative, ne voir que ses propres lots
    const createurId =
      ['AGRICULTEUR', 'COOPERATIVE'].includes(req.user.role) && req.user.role !== 'ADMIN'
        ? req.user.id
        : req.query.createurId;

    const result = await lotsService.getLots({
      page: Number(page) || 1,
      limit: Math.min(Number(limit) || 20, 100),
      statut,
      espece,
      createurId,
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
}

async function getLot(req, res, next) {
  try {
    const lot = await lotsService.getLotById(req.params.lotId);
    return success(res, lot);
  } catch (err) {
    next(err);
  }
}

async function transferLot(req, res, next) {
  try {
    const transfer = await lotsService.transferLot(
      { lotId: req.params.lotId, ...req.body },
      req.user.id
    );
    return success(res, transfer, 'Lot transféré avec succès');
  } catch (err) {
    next(err);
  }
}

module.exports = { createLot, getLots, getLot, transferLot };