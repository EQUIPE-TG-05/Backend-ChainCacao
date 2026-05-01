// ============================================================
// ChainCacao — src/middlewares/auth.middleware.js
// Vérification JWT et contrôle des rôles
// ============================================================

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { error: sendError } = require('../utils/response');

/**
 * authenticate — vérifie le token JWT dans Authorization: Bearer <token>
 * Attache le payload décodé à req.user
 * req.user = { id, email, role, nom, prenom }
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'Token d\'authentification manquant', 401, 'AUTH_MISSING_TOKEN');
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Token expiré, reconnectez-vous', 401, 'AUTH_TOKEN_EXPIRED');
    }
    return sendError(res, 'Token invalide', 401, 'AUTH_TOKEN_INVALID');
  }
}

/**
 * authorize(...roles) — vérifie que l'utilisateur a le bon rôle
 * Usage : authorize('COOPERATIVE', 'TRANSFORMATEUR')
 * Toujours utilisé APRÈS authenticate
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Non authentifié', 401, 'AUTH_REQUIRED');
    }

    // ADMIN a accès à tout
    if (req.user.role === 'ADMIN') return next();

    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        `Accès refusé. Rôles autorisés : ${roles.join(', ')}`,
        403,
        'AUTH_FORBIDDEN'
      );
    }

    next();
  };
}

module.exports = { authenticate, authorize };