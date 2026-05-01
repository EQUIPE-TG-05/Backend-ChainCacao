// ============================================================
// ChainCacao — tests/api.test.js
// Tests d'intégration complets du flux : register → login → lot → transfer → verify
// Usage : npm test
// ============================================================

const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/database');

// Variables partagées entre les tests
let tokenAgriculteur, tokenCooperative, tokenTransformateur, tokenExportateur;
let agriculteurId, cooperativeId, transformateurId, exportateurId;
let lotId;

// ── Nettoyage ─────────────────────────────────────────────────
beforeAll(async () => {
  // Nettoyer les données de test
  await prisma.transfer.deleteMany({ where: { lot: { lotId: { startsWith: 'TG-CAC-2026-99' } } } });
  await prisma.lot.deleteMany({ where: { lotId: { startsWith: 'TG-CAC-2026-99' } } });
  await prisma.user.deleteMany({ where: { email: { contains: '@test.chaincacao' } } });
});

afterAll(async () => {
  await prisma.transfer.deleteMany({ where: { lot: { lotId: { startsWith: 'TG-CAC-2026-99' } } } });
  await prisma.lot.deleteMany({ where: { lotId: { startsWith: 'TG-CAC-2026-99' } } });
  await prisma.user.deleteMany({ where: { email: { contains: '@test.chaincacao' } } });
  await prisma.$disconnect();
});

// ── 1. SANTÉ API ─────────────────────────────────────────────
describe('GET /api/v1/health', () => {
  it('retourne le statut du service', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('ChainCacao API');
  });
});

// ── 2. INSCRIPTION ────────────────────────────────────────────
describe('POST /api/v1/auth/register', () => {
  it('inscrit un agriculteur', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'agri@test.chaincacao',
        password: 'Test1234!',
        nom: 'Testeur',
        prenom: 'Agriculteur',
        role: 'AGRICULTEUR',
        region: 'Plateaux',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeDefined();
    tokenAgriculteur = res.body.data.token;
    agriculteurId = res.body.data.user.id;
  });

  it('inscrit une coopérative', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'coop@test.chaincacao',
        password: 'Test1234!',
        nom: 'Coopérative Test',
        prenom: 'Kpalimé',
        role: 'COOPERATIVE',
        organisation: 'Coop Test Kpalimé',
      });
    expect(res.status).toBe(201);
    tokenCooperative = res.body.data.token;
    cooperativeId = res.body.data.user.id;
  });

  it('inscrit un transformateur', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'transfo@test.chaincacao',
        password: 'Test1234!',
        nom: 'Transformateur Test',
        prenom: 'Lomé',
        role: 'TRANSFORMATEUR',
        organisation: 'Transfo SARL Test',
      });
    expect(res.status).toBe(201);
    tokenTransformateur = res.body.data.token;
    transformateurId = res.body.data.user.id;
  });

  it('inscrit un exportateur', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'export@test.chaincacao',
        password: 'Test1234!',
        nom: 'Exportateur Test',
        prenom: 'Port',
        role: 'EXPORTATEUR',
        organisation: 'Export Co Test',
      });
    expect(res.status).toBe(201);
    tokenExportateur = res.body.data.token;
    exportateurId = res.body.data.user.id;
  });

  it('rejette un email déjà utilisé', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'agri@test.chaincacao',
        password: 'Test1234!',
        nom: 'Doublon',
        prenom: 'Test',
        role: 'AGRICULTEUR',
      });
    expect(res.status).toBe(409);
  });

  it('rejette un rôle invalide', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'x@test.chaincacao', password: 'Test1234!', nom: 'X', prenom: 'Y', role: 'HACKER' });
    expect(res.status).toBe(422);
  });
});

// ── 3. CONNEXION ──────────────────────────────────────────────
describe('POST /api/v1/auth/login', () => {
  it('connecte avec bonnes credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'agri@test.chaincacao', password: 'Test1234!' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('rejette mauvais mot de passe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'agri@test.chaincacao', password: 'mauvais' });
    expect(res.status).toBe(401);
  });
});

// ── 4. PROFIL ─────────────────────────────────────────────────
describe('GET /api/v1/auth/me', () => {
  it('retourne le profil de l\'utilisateur connecté', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenAgriculteur}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('agri@test.chaincacao');
    expect(res.body.data.password).toBeUndefined(); // pas de mot de passe exposé
  });

  it('rejette sans token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});

// ── 5. CRÉATION DE LOT ────────────────────────────────────────
describe('POST /api/v1/lots', () => {
  it('crée un lot avec succès (agriculteur)', async () => {
    const res = await request(app)
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${tokenAgriculteur}`)
      .send({
        espece: 'Cacao Forastero',
        poidsKg: 350,
        latitude: 6.8954,
        longitude: 0.6313,
        dateRecolte: '2026-01-20',
        description: 'Lot de test intégration',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.lotId).toMatch(/^TG-CAC-\d{4}-\d{5}$/);
    expect(res.body.data.statut).toBe('ENREGISTRE');
    lotId = res.body.data.lotId;
  });

  it('rejette les données invalides', async () => {
    const res = await request(app)
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${tokenAgriculteur}`)
      .send({ espece: 'Cacao Forastero' }); // poids et GPS manquants
    expect(res.status).toBe(422);
    expect(res.body.error.details).toBeDefined();
  });

  it('rejette un exportateur qui essaie de créer un lot', async () => {
    const res = await request(app)
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${tokenExportateur}`)
      .send({
        espece: 'Cacao Forastero',
        poidsKg: 100,
        latitude: 6.0,
        longitude: 1.0,
        dateRecolte: '2026-01-20',
      });
    expect(res.status).toBe(403);
  });
});

// ── 6. LECTURE DES LOTS ───────────────────────────────────────
describe('GET /api/v1/lots', () => {
  it('liste les lots', async () => {
    const res = await request(app)
      .get('/api/v1/lots')
      .set('Authorization', `Bearer ${tokenAgriculteur}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.lots)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('retourne le détail d\'un lot', async () => {
    const res = await request(app)
      .get(`/api/v1/lots/${lotId}`)
      .set('Authorization', `Bearer ${tokenAgriculteur}`);
    expect(res.status).toBe(200);
    expect(res.body.data.lotId).toBe(lotId);
    expect(res.body.data.transfers).toEqual([]);
  });
});

// ── 7. TRANSFERTS ─────────────────────────────────────────────
describe('POST /api/v1/lots/:lotId/transfer', () => {
  it('transfère le lot à la coopérative', async () => {
    const res = await request(app)
      .post(`/api/v1/lots/${lotId}/transfer`)
      .set('Authorization', `Bearer ${tokenAgriculteur}`)
      .send({ versActeurId: cooperativeId, notes: 'Bon lot, bien séché', poidsVerifie: 348 });
    expect(res.status).toBe(200);
    expect(res.body.data.lot.statut).toBe('COOPERATIVE');
  });

  it('la coopérative transfère au transformateur', async () => {
    const res = await request(app)
      .post(`/api/v1/lots/${lotId}/transfer`)
      .set('Authorization', `Bearer ${tokenCooperative}`)
      .send({ versActeurId: transformateurId, notes: 'Qualité vérifiée' });
    expect(res.status).toBe(200);
    expect(res.body.data.lot.statut).toBe('TRANSFORMATEUR');
  });

  it('le transformateur transfère à l\'exportateur', async () => {
    const res = await request(app)
      .post(`/api/v1/lots/${lotId}/transfer`)
      .set('Authorization', `Bearer ${tokenTransformateur}`)
      .send({ versActeurId: exportateurId, notes: 'Traitement terminé, prêt export' });
    expect(res.status).toBe(200);
    expect(res.body.data.lot.statut).toBe('EXPORTE');
  });

  it('rejette un transfert d\'un lot déjà exporté', async () => {
    const res = await request(app)
      .post(`/api/v1/lots/${lotId}/transfer`)
      .set('Authorization', `Bearer ${tokenExportateur}`)
      .send({ versActeurId: agriculteurId });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LOT_ALREADY_EXPORTED');
  });

  it('rejette le transfert par un acteur non-courant', async () => {
    // Créer un nouveau lot d'abord
    const newLot = await request(app)
      .post('/api/v1/lots')
      .set('Authorization', `Bearer ${tokenAgriculteur}`)
      .send({ espece: 'Arabica', poidsKg: 100, latitude: 6.0, longitude: 0.6, dateRecolte: '2026-01-20' });
    const newLotId = newLot.body.data.lotId;

    // La coopérative ne devrait pas pouvoir transférer (pas l'acteur actuel)
    const res = await request(app)
      .post(`/api/v1/lots/${newLotId}/transfer`)
      .set('Authorization', `Bearer ${tokenCooperative}`)
      .send({ versActeurId: transformateurId });
    expect(res.status).toBe(403);
  });
});

// ── 8. VÉRIFICATION PUBLIQUE ──────────────────────────────────
describe('GET /api/v1/verify/:lotId (public)', () => {
  it('vérifie un lot avec son historique complet', async () => {
    const res = await request(app).get(`/api/v1/verify/${lotId}`);
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.lot.lotId).toBe(lotId);
    expect(data.lot.statut).toBe('EXPORTE');
    expect(data.timeline).toHaveLength(4); // 1 création + 3 transferts
    expect(data.eudrCompliance.hasGPS).toBe(true);
    expect(data.traceabilityScore).toBeGreaterThan(50);
  });

  it('retourne 404 pour un lot inexistant', async () => {
    const res = await request(app).get('/api/v1/verify/TG-CAC-9999-99999');
    expect(res.status).toBe(404);
  });

  it('retourne le QR code PNG', async () => {
    const res = await request(app).get(`/api/v1/verify/${lotId}/qr`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/png');
  });

  it('accessible sans authentification', async () => {
    const res = await request(app).get(`/api/v1/verify/${lotId}`);
    expect(res.status).toBe(200); // pas de 401
  });
});