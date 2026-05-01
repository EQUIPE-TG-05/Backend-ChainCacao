// ============================================================
// ChainCacao — src/controllers/auth.controller.js
// Extrait les données de req, appelle le service, retourne la réponse
// Zéro logique métier ici — uniquement orchestration
// ============================================================

const authService = require('../services/auth.service');
const { success, created } = require('../utils/response');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return created(res, result, 'Compte créé avec succès');
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return success(res, result, 'Connexion réussie');
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

async function listActors(req, res, next) {
  try {
    const actors = await authService.listActors();
    return success(res, actors);
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getProfile, listActors };