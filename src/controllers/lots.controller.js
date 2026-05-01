const lotsService = require('../services/lots.service');
const { success } = require('../utils/response');

/**
 * GET /api/v1/lots
 * Liste filtrée selon le rôle de l'utilisateur connecté
 */
async function getLots(req, res, next) {
  try {
    const result = await lotsService.getLots(req.user, {
      page:   parseInt(req.query.page)  || 1,
      limit:  parseInt(req.query.limit) || 20,
      statut: req.query.statut || undefined,
      espece: req.query.espece || undefined,
    });
    success(res, result);
  } catch (err) {
    next(err);
  }
}
/**
 * POST /api/v1/lots
 * Créer un nouveau lot
 */
async function createLot(req, res, next) {
  try {
    const lot = await lotsService.createLot(req.body, req.user.id);
    success(res, lot, 'Lot créé avec succès', 201);
  } catch (err) {
    next(err);
  }
}
/**
 * GET /api/v1/lots/:lotId
 * Détail complet d'un lot avec historique
 */
async function getLot(req, res, next) {
  try {
    const lot = await lotsService.getLotById(req.params.lotId);
    success(res, lot);
  } catch (err) {
    next(err);
  }
}
/**
 * POST /api/v1/lots/:lotId/transfer
 * Transférer le lot vers l'acteur suivant
 */
async function transferLot(req, res, next) {
  try {
    const transfer = await lotsService.transferLot(
      { lotId: req.params.lotId, ...req.body },
      req.user.id
    );
    success(res, transfer, 'Lot transféré avec succès');
  } catch (err) {
    next(err);
  }
}

module.exports = { getLots, createLot, getLot, transferLot };