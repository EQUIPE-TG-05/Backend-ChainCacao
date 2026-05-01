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

router.get('/stats', require('../middlewares/auth.middleware').authenticate, async (req, res, next) => {
  try {
    const { prisma } = require('../config/database');
    const user = req.user;

    // Filtre selon le rôle (même logique que les lots)
    const lotFilter = user.role === 'AGRICULTEUR'
      ? { createurId: user.id }
      : user.role === 'ADMIN'
      ? {}
      : {
          OR: [
            { acteurActuelId: user.id },
            { createurId: user.id },
            { transfers: { some: { versActeurId: user.id } } }, // ← ajout
          ],
        };

    const [totalLots, lotsByStatut, lotsRecents, totalTransfers] = await Promise.all([
      // Total des lots visibles par cet utilisateur
      prisma.lot.count({ where: lotFilter }),

      // Répartition par statut
      prisma.lot.groupBy({
        by: ['statut'],
        where: lotFilter,
        _count: { statut: true },
      }),

      // 5 derniers lots avec créateur
      prisma.lot.findMany({
        where: lotFilter,
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          lotId: true,
          espece: true,
          poidsKg: true,
          statut: true,
          createdAt: true,
          createur: { select: { nom: true, prenom: true, organisation: true } },
        },
      }),

      // Nombre de transferts (admin voit tout, autres voient les leurs)
      prisma.transfer.count({
      where: user.role === 'ADMIN'
    ? {}
    : { OR: [{ deActeurId: user.id }, { versActeurId: user.id }] }, // ← corrigé
}),
    ]);

    // Ajouter totalUsers seulement pour ADMIN
    const totalUsers = user.role === 'ADMIN'
      ? await prisma.user.count()
      : undefined;

    res.json({
      success: true,
      data: {
        totalLots,
        totalTransfers,
        ...(totalUsers !== undefined && { totalUsers }),
        lotsByStatut: lotsByStatut.reduce((acc, l) => {
          acc[l.statut] = l._count.statut;
          return acc;
        }, {}),
        lotsRecents,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Routes métier
router.use('/auth', require('./auth.routes'));
router.use('/lots', require('./lots.routes'));
router.use('/verify', require('./verify.routes'));

module.exports = router;