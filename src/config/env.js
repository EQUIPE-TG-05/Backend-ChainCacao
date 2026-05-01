// ============================================================
// ChainCacao — src/config/env.js
// Charge et valide toutes les variables d'environnement
// L'app plante immédiatement si une variable critique manque
// ============================================================

require('dotenv').config();

const required = ['DATABASE_URL', 'JWT_SECRET'];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`\n❌ Variables d'environnement manquantes : ${missing.join(', ')}`);
  console.error('👉 Copie .env.example en .env et remplis les valeurs\n');
  process.exit(1);
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,

  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || 'http://localhost:3001,http://localhost:8081')
    .split(',')
    .map((o) => o.trim()),

  // Blockchain
  BLOCKCHAIN_MODE: process.env.BLOCKCHAIN_MODE || 'mock', // 'mock' | 'live'
  INFURA_API_KEY: process.env.INFURA_API_KEY,
  ALCHEMY_API_KEY: process.env.ALCHEMY_API_KEY,
  BLOCKCHAIN_PRIVATE_KEY: process.env.BLOCKCHAIN_PRIVATE_KEY,
  CONTRACT_ADDRESS: process.env.CONTRACT_ADDRESS,

  // Upload
  MAX_FILE_SIZE_MB: Number(process.env.MAX_FILE_SIZE_MB) || 10,
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',

  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
};