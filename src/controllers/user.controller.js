// src/controllers/user.controller.js
const userService = require('../services/user.service');
const { success } = require('../utils/response');

const getAll = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await userService.findAll({ page: +page || 1, limit: +limit || 10 });
    success(res, result);
  } catch (err) {
    next(err);
  }
};

const getOne = async (req, res, next) => {
  try {
    const user = await userService.findById(req.params.id);
    success(res, user);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const user = await userService.update(req.params.id, req.body);
    success(res, user, 'Utilisateur mis à jour.');
  } catch (err) {
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    await userService.remove(req.params.id);
    success(res, null, 'Utilisateur supprimé.', 200);
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getOne, update, remove };
