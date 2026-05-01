// ============================================================
// ChainCacao — src/app.js
// Configuration Express — zéro logique métier ici
// ============================================================

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');

const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');
const logger = require('./utils/logger');

const app = express();

// ── Sécurité ─────────────────────────────────────────────────
app.use(helmet());

// ── CORS ─────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      // Autoriser les requêtes sans origin (Postman, mobile, curl)
      if (!origin) return callback(null, true);
      if (env.ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origine ${origin} non autorisée`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ── Rate Limiting ─────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT', message: 'Trop de requêtes. Réessayez dans 15 minutes.' },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // max 10 tentatives de login par 15 min
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_AUTH', message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  },
});

app.use('/api/v1/auth/login', authLimiter);
app.use('/api/', limiter);

// ── Parsing ───────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Logging HTTP ─────────────────────────────────────────────
if (env.isDevelopment) {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.info(msg.trim()) },
    })
  );
}

// ── Routes API ────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── Route racine ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'ChainCacao API',
    description: 'Traçabilité blockchain de la filière café-cacao au Togo',
    version: '1.0.0',
    docs: '/api/v1/health',
    hackathon: 'Miabe Hackathon 2026 — Équipe ChainCacao',
  });
});

// ── Gestion des erreurs (TOUJOURS à la fin) ──────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;