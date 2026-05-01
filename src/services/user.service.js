// src/services/user.service.js
const prisma = require('../config/database');

/**
 * Récupère tous les utilisateurs (sans les mots de passe)
 */
const findAll = async ({ page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take: limit,
      select: { id: true, email: true, name: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count(),
  ]);

  return {
    data: users,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

/**
 * Récupère un utilisateur par ID
 */
const findById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  if (!user) {
    const err = new Error('Utilisateur introuvable.');
    err.statusCode = 404;
    throw err;
  }
  return user;
};

/**
 * Met à jour un utilisateur
 */
const update = async (id, data) => {
  await findById(id); // lève 404 si absent
  return prisma.user.update({
    where: { id },
    data,
    select: { id: true, email: true, name: true, role: true, updatedAt: true },
  });
};

/**
 * Supprime un utilisateur
 */
const remove = async (id) => {
  await findById(id);
  await prisma.user.delete({ where: { id } });
};

module.exports = { findAll, findById, update, remove };
