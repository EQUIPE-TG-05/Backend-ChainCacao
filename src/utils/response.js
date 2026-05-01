function success(res, data = null, message = 'OK', statusCode = 200) {
  const body = { success: true };
  if (message !== 'OK') body.message = message;
  if (data !== null) body.data = data;
  return res.status(statusCode).json(body);
}

function created(res, data, message = 'Ressource creee avec succes') {
  return success(res, data, message, 201);
}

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

