// ============================================================
// ChainCacao — src/config/database.js
// Singleton PrismaClient — une seule connexion dans toute l'app
// ============================================================

const { PrismaClient } = require('@prisma/client');
const env = require('./env');

const prisma = new PrismaClient({
  log: env.isDevelopment ? ['warn', 'error'] : ['error'],
});

// Vérification de la connexion au démarrage
async function connectDatabase() {
  try {
    await prisma.$connect();
    console.log('✅ Base de données connectée');
  } catch (error) {
    console.error('❌ Impossible de se connecter à la base de données :', error.message);
    console.error('👉 Vérifie DATABASE_URL dans ton .env');
    process.exit(1);
  }
}

module.exports = { prisma, connectDatabase };