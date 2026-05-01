// ============================================================
// ChainCacao — src/models/schemas.js
// Tous les schémas Joi de validation des requêtes entrantes
// ============================================================

const Joi = require('joi');

// ── Authentification ────────────────────────────────────────

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Email invalide',
    'any.required': 'Email requis',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Mot de passe trop court (8 caractères minimum)',
    'any.required': 'Mot de passe requis',
  }),
  nom: Joi.string().min(2).max(100).required().messages({
    'any.required': 'Nom requis',
  }),
  prenom: Joi.string().min(2).max(100).required().messages({
    'any.required': 'Prénom requis',
  }),
  telephone: Joi.string()
    .pattern(/^\+?[0-9]{8,15}$/)
    .optional()
    .messages({ 'string.pattern.base': 'Numéro de téléphone invalide' }),
  role: Joi.string()
    .valid('AGRICULTEUR', 'COOPERATIVE', 'TRANSFORMATEUR', 'EXPORTATEUR')
    .required()
    .messages({
      'any.only': 'Rôle invalide. Valeurs : AGRICULTEUR, COOPERATIVE, TRANSFORMATEUR, EXPORTATEUR',
      'any.required': 'Rôle requis',
    }),
  organisation: Joi.string().max(200).optional(),
  region: Joi.string().max(100).optional(),
  walletAddress: Joi.string()
    .pattern(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .messages({ 'string.pattern.base': 'Adresse Ethereum invalide (format 0x...)' }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'any.required': 'Email requis',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Mot de passe requis',
  }),
});

// ── Lots ────────────────────────────────────────────────────

const createLotSchema = Joi.object({
  espece: Joi.string()
    .valid('Cacao Forastero', 'Cacao Trinitario', 'Cacao Criollo', 'Arabica', 'Robusta')
    .required()
    .messages({
      'any.only': 'Espèce invalide',
      'any.required': 'Espèce requise',
    }),
  poidsKg: Joi.number().positive().max(100000).required().messages({
    'number.positive': 'Poids doit être positif',
    'any.required': 'Poids requis',
  }),
  latitude: Joi.number().min(-90).max(90).required().messages({
    'any.required': 'Latitude GPS requise',
    'number.min': 'Latitude invalide (-90 à 90)',
    'number.max': 'Latitude invalide (-90 à 90)',
  }),
  longitude: Joi.number().min(-180).max(180).required().messages({
    'any.required': 'Longitude GPS requise',
  }),
  altitude: Joi.number().min(0).max(5000).optional(),
  dateRecolte: Joi.date().iso().max('now').required().messages({
    'any.required': 'Date de récolte requise',
    'date.max': 'La date de récolte ne peut pas être dans le futur',
  }),
  description: Joi.string().max(1000).optional(),
});

// ── Transferts ──────────────────────────────────────────────

const transferLotSchema = Joi.object({
  versActeurId: Joi.string().uuid().required().messages({
    'any.required': "ID de l'acteur destinataire requis",
    'string.uuid': 'ID invalide (format UUID requis)',
  }),
  notes: Joi.string().max(500).optional(),
  poidsVerifie: Joi.number().positive().optional(),
});

// ── Vérification publique ────────────────────────────────────

const verifySchema = Joi.object({
  lotId: Joi.string()
    .pattern(/^TG-(CAC|CAF)-[0-9]{4}-[0-9]{5}$/)
    .required()
    .messages({
      'string.pattern.base': 'Format de lotId invalide (ex: TG-CAC-2026-00142)',
      'any.required': 'lotId requis',
    }),
});

module.exports = {
  registerSchema,
  loginSchema,
  createLotSchema,
  transferLotSchema,
  verifySchema,
};