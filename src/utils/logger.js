// ============================================================
// ChainCacao — src/utils/logger.js
// Winston : logs colorés en dev, JSON structuré en production
// ============================================================

const winston = require('winston');
const path = require('path');
const env = require('../config/env');

const { combine, timestamp, colorize, printf, json } = winston.format;

// Format console lisible pour le développement
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ timestamp, level, message, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} [${level}] ${message}${extra}`;
  })
);

// Format JSON pour la production (Datadog, CloudWatch, etc.)
const prodFormat = combine(timestamp(), json());

const transports = [
  new winston.transports.Console({
    format: env.isProduction ? prodFormat : devFormat,
  }),
];

// En production, aussi écrire les erreurs dans un fichier
if (env.isProduction) {
  transports.push(
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      format: prodFormat,
    })
  );
}

const logger = winston.createLogger({
  level: env.isDevelopment ? 'debug' : 'info',
  transports,
});

module.exports = logger;