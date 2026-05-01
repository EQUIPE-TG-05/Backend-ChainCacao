// ============================================================
// ChainCacao — src/middlewares/error.middleware.js
// Filet de sécurité global : toutes les erreurs arrivent ici
// ============================================================

const logger = require('../utils/logger');

/**
 * notFound — attrape les routes inconnues (404)
 */
function notFound(req, res, next) {
  const err = new Error(`Route introuvable : ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  err.code = 'NOT_FOUND';
  next(err);
}

/**
 * errorHandler — gestionnaire global d'erreurs
 * Toute erreur passée via next(err) arrive ici
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Log l'erreur
  if (err.statusCode >= 500 || !err.statusCode) {
    logger.error('Erreur serveur', {
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
    });
  }

  // ── Erreurs Prisma ────────────────────────────────────────
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Erreur serveur interne';
  let code = err.code || 'INTERNAL_ERROR';

  if (err.code === 'P2002') {
    // Violation d'unicité (email déjà utilisé, lotId déjà existant, etc.)
    const field = err.meta?.target?.[0] || 'champ';
    statusCode = 409;
    message = `Un enregistrement avec ce ${field} existe déjà`;
    code = 'DUPLICATE_ENTRY';
  }

  if (err.code === 'P2025') {
    // Record not found
    statusCode = 404;
    message = 'Ressource introuvable en base de données';
    code = 'NOT_FOUND';
  }

  if (err.code === 'P2003') {
    // Foreign key constraint
    statusCode = 400;
    message = 'Référence invalide (ressource liée introuvable)';
    code = 'INVALID_REFERENCE';
  }

  // Ne pas exposer les détails en production
  const body = {
    success: false,
    error: { code, message },
  };

  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    body.error.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };