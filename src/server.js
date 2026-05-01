// ============================================================
// ChainCacao — src/server.js
// Point d'entrée : démarre le serveur, connecte la DB et la blockchain
// ============================================================

const app = require('./app');
const env = require('./config/env');
const { connectDatabase } = require('./config/database');
const blockchainService = require('./services/blockchain.service');
const logger = require('./utils/logger');

async function startServer() {
  try {
    // 1. Connexion base de données
    await connectDatabase();

    // 2. Initialisation blockchain (mock ou live)
    await blockchainService.init();

    // 3. Démarrage du serveur HTTP
    const server = app.listen(env.PORT, () => {
      logger.info('');
      logger.info('╔══════════════════════════════════════════════════╗');
      logger.info('║             ChainCacao API — Démarré             ║');
      logger.info('╚══════════════════════════════════════════════════╝');
      logger.info(`Environnement  : ${env.NODE_ENV}`);
      logger.info(`Serveur        : http://localhost:${env.PORT}`);
      logger.info(`Santé API      : http://localhost:${env.PORT}/api/v1/health`);
      logger.info(`Blockchain     : Mode ${env.BLOCKCHAIN_MODE.toUpperCase()}`);
      logger.info('');
    });

    // Gestion propre de l'arrêt (Ctrl+C, SIGTERM)
    const shutdown = async (signal) => {
      logger.info(`\n📴 Signal ${signal} reçu — arrêt propre...`);
      server.close(async () => {
        const { prisma } = require('./config/database');
        await prisma.$disconnect();
        logger.info('✅ Serveur arrêté proprement');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('❌ Impossible de démarrer le serveur', { error: error.message });
    process.exit(1);
  }
}

startServer();