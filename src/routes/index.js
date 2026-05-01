// src/routes/index.js — Agrège et monte tous les routeurs
const router = require('express').Router();

// Route de santé — accessible sans auth
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'ChainCacao API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    blockchain: process.env.BLOCKCHAIN_MODE || 'mock',
  });
});

// Routes métier
router.use('/auth', require('./auth.routes'));
router.use('/lots', require('./lots.routes'));
router.use('/verify', require('./verify.routes'));

module.exports = router;