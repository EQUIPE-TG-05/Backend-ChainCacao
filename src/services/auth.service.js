// ============================================================
// ChainCacao — src/services/auth.service.js
// Toute la logique d'authentification (inscription, connexion)
// ============================================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const env = require('../config/env');

/**
 * Inscrit un nouvel utilisateur
 */
async function register(data) {
  // Vérifier si l'email existe déjà
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    const err = new Error('Cet email est déjà utilisé');
    err.statusCode = 409;
    err.code = 'EMAIL_TAKEN';
    throw err;
  }

  // Hasher le mot de passe
  const hashedPassword = await bcrypt.hash(data.password, 12);

  // Créer l'utilisateur
  const user = await prisma.user.create({
    data: {
      ...data,
      password: hashedPassword,
    },
    select: {
      id: true,
      email: true,
      nom: true,
      prenom: true,
      role: true,
      organisation: true,
      region: true,
      createdAt: true,
    },
  });

  // Générer le JWT
  const token = generateToken(user);

  return { user, token };
}

/**
 * Connecte un utilisateur existant
 */
async function login({ email, password }) {
  // Trouver l'utilisateur
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    const err = new Error('Email ou mot de passe incorrect');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  // Vérifier le mot de passe
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    const err = new Error('Email ou mot de passe incorrect');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  // Exclure le mot de passe de la réponse
  const { password: _, ...userSafe } = user;

  // Générer le JWT
  const token = generateToken(userSafe);

  return { user: userSafe, token };
}

/**
 * Retourne le profil de l'utilisateur connecté
 */
async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      nom: true,
      prenom: true,
      telephone: true,
      role: true,
      organisation: true,
      region: true,
      walletAddress: true,
      createdAt: true,
      _count: {
        select: { lotsCreated: true },
      },
    },
  });

  if (!user) {
    const err = new Error('Utilisateur introuvable');
    err.statusCode = 404;
    throw err;
  }

  return user;
}

/**
 * Liste tous les acteurs (pour le choix du destinataire d'un transfert)
 */
async function listActors(excludeRole = null) {
  return prisma.user.findMany({
    where: {
      isActive: true,
      ...(excludeRole ? { NOT: { role: excludeRole } } : {}),
    },
    select: {
      id: true,
      nom: true,
      prenom: true,
      role: true,
      organisation: true,
      region: true,
    },
    orderBy: { role: 'asc' },
  });
}

// ── Utilitaires privés ───────────────────────────────────────

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

module.exports = { register, login, getProfile, listActors };