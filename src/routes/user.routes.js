// src/routes/user.routes.js
const router = require('express').Router();
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { updateUserSchema } = require('../models/schemas');

// Toutes les routes sont protégées
router.use(authenticate);

router.get('/', authorize('ADMIN'), userController.getAll);
router.get('/:id', userController.getOne);
router.patch('/:id', validate(updateUserSchema), userController.update);
router.delete('/:id', authorize('ADMIN'), userController.remove);

module.exports = router;
