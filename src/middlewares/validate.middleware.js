// ============================================================
// ChainCacao — src/middlewares/validate.middleware.js
// Valide req.body avec un schéma Joi avant d'atteindre le controller
// Retourne 422 avec les champs invalides si ça ne passe pas
// ============================================================

const { error: sendError } = require('../utils/response');

/**
 * Middleware factory : validate(schema)
 * Usage dans les routes : router.post('/login', validate(loginSchema), controller.login)
 */
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,    // récupérer TOUTES les erreurs, pas juste la première
      allowUnknown: false,  // interdire les champs non déclarés dans le schéma
      stripUnknown: true,   // supprimer les champs inconnus (sécurité)
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/['"]/g, ''),
      }));

      return res.status(422).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Données invalides',
          details,
        },
      });
    }

    // Remplacer req.body par la valeur validée et nettoyée
    req.body = value;
    next();
  };
}

module.exports = validate;