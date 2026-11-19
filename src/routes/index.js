'use strict';

const { Router } = require('express');
const hotelesRoutes = require('./hoteles.routes');
const reservasRoutes = require('./reservas.routes');
const { verificarConexion } = require('../config/database');
const respuesta = require('../utils/respuesta');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

/** GET /api/v1/salud: comprueba que la API y la base responden. */
router.get(
  '/salud',
  asincrono(async (_req, res) => {
    const base = await verificarConexion();
    return respuesta.ok(res, { estado: 'activo', base });
  }),
);

router.use('/hoteles', hotelesRoutes);
router.use('/reservas', reservasRoutes);

module.exports = router;
