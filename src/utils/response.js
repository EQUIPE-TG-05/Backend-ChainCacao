// ============================================================
// ChainCacao — src/utils/response.js
// Format uniforme pour TOUTES les réponses API
// ============================================================

/**
 * Réponse de succès
 * { success: true, data: {...}, message: "..." }
 */
function success(res, data = null, message = 'OK', statusCode = 200) {
  const body = { success: true };
  if (message !== 'OK') body.message = message;
  if (data !== null) body.data = data;
  return res.status(statusCode).json(body);
}

/**
 * Réponse de création (201)
 */
function created(res, data, message = 'Ressource créée avec succès') {
  return success(res, data, message, 201);
}

/**
 * Réponse d'erreur
 * { success: false, error: { code: "...", message: "..." } }
 */
function error(res, message = 'Une erreur est survenue', statusCode = 500, code = null) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code: code || `HTTP_${statusCode}`,
      message,
    },
  });
}

module.exports = { success, created, error };