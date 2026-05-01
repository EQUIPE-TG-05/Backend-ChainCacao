// src/routes/auth.routes.js
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { registerSchema, loginSchema } = require('../models/schemas');
const authController = require('../controllers/auth.controller');

// POST /api/v1/auth/register — Créer un compte
router.post('/register', validate(registerSchema), authController.register);

// POST /api/v1/auth/login — Se connecter
router.post('/login', validate(loginSchema), authController.login);

// GET /api/v1/auth/me — Mon profil (authentifié)
router.get('/me', authenticate, authController.getProfile);

// GET /api/v1/auth/actors — Liste des acteurs (pour menu déroulant transfert)
router.get('/actors', authenticate, authController.listActors);

module.exports = router;