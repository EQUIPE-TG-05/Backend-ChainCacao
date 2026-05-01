// tests/auth.test.js
const request = require('supertest');
const app = require('../src/app');

describe('Auth Routes', () => {
  const testUser = {
    email: `test_${Date.now()}@example.com`,
    password: 'Test1234!',
    name: 'Test User',
  };
  let token;

  describe('POST /api/v1/auth/register', () => {
    it('doit créer un compte et retourner un token', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(testUser);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('doit refuser un email déjà utilisé', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(testUser);
      expect(res.status).toBe(409);
    });

    it('doit refuser un mot de passe faible', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: 'new@example.com', password: '123' });
      expect(res.status).toBe(422);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('doit connecter l\'utilisateur et retourner un token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.email, password: testUser.password });
      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
      token = res.body.data.token;
    });

    it('doit refuser un mauvais mot de passe', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: testUser.email, password: 'wrong' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('doit retourner le profil si token valide', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(testUser.email);
    });

    it('doit refuser sans token', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });
  });
});
