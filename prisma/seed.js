// ============================================================
// ChainCacao — Seed : données initiales de démonstration
// Commande : npm run db:seed
// ============================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log(' Démarrage du seed ChainCacao...\n');

  // Nettoyer les données existantes (ordre FK obligatoire)
  await prisma.transfer.deleteMany();
  await prisma.lot.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash('Demo1234!', 10);

  // ── Créer les acteurs de démonstration ──────────────────────
  const admin = await prisma.user.create({
    data: {
      email: 'admin@chaincacao.tg',
      password,
      nom: 'Admin',
      prenom: 'ChainCacao',
      role: 'ADMIN',
      organisation: 'ChainCacao',
    },
  });

  const agriculteur = await prisma.user.create({
    data: {
      email: 'agriculteur@chaincacao.tg',
      password,
      nom: 'Koffi',
      prenom: 'Mensah',
      telephone: '+22890123456',
      role: 'AGRICULTEUR',
      region: 'Plateaux',
      organisation: 'Village de Kpalimé',
    },
  });

  const cooperative = await prisma.user.create({
    data: {
      email: 'cooperative@chaincacao.tg',
      password,
      nom: 'Coopérative',
      prenom: 'Kpalimé Cacao',
      telephone: '+22891234567',
      role: 'COOPERATIVE',
      region: 'Plateaux',
      organisation: 'Coopérative Agricole Kpalimé',
    },
  });

  const transformateur = await prisma.user.create({
    data: {
      email: 'transformateur@chaincacao.tg',
      password,
      nom: 'Adzovi',
      prenom: 'Adzo',
      telephone: '+22892345678',
      role: 'TRANSFORMATEUR',
      region: 'Maritime',
      organisation: 'Togo Cacao Processing SARL',
    },
  });

  const exportateur = await prisma.user.create({
    data: {
      email: 'exportateur@chaincacao.tg',
      password,
      nom: 'Kpeglo',
      prenom: 'Kwame',
      telephone: '+22893456789',
      role: 'EXPORTATEUR',
      region: 'Maritime',
      organisation: 'West Africa Export Co.',
    },
  });

  console.log('✅ Utilisateurs créés :');
  console.log('   Admin         : admin@chaincacao.tg');
  console.log('   Agriculteur   : agriculteur@chaincacao.tg');
  console.log('   Coopérative   : cooperative@chaincacao.tg');
  console.log('   Transformateur: transformateur@chaincacao.tg');
  console.log('   Exportateur   : exportateur@chaincacao.tg');
  console.log('   (Mot de passe commun : Demo1234!)\n');

  // ── Créer un lot de démonstration ───────────────────────────
  const lot = await prisma.lot.create({
    data: {
      lotId: 'TG-CAC-2026-00001',
      espece: 'Cacao Forastero',
      poidsKg: 500,
      latitude: 6.8954,
      longitude: 0.6313,
      altitude: 320,
      dateRecolte: new Date('2026-01-15'),
      description: 'Lot de démonstration — première récolte 2026',
      statut: 'ENREGISTRE',
      createurId: agriculteur.id,
      acteurActuelId: agriculteur.id,
      blockchainConfirmed: false,
    },
  });

  console.log(`✅ Lot de démo créé : ${lot.lotId}`);
  console.log('   Espèce  : Cacao Forastero');
  console.log('   Poids   : 500 kg');
  console.log('   GPS     : 6.8954°N, 0.6313°E (région Kpalimé)\n');

  console.log(' Seed terminé ! Vous pouvez maintenant tester l\'API.\n');
  console.log(' Endpoints de test :');
  console.log('   POST /api/v1/auth/login');
  console.log('   GET  /api/v1/lots');
  console.log('   GET  /api/v1/verify/TG-CAC-2026-00001\n');
}

main()
  .catch((e) => {
    console.error('❌ Erreur seed :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });