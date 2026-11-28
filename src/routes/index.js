'use strict';

const { Router } = require('express');
const hotelesRoutes = require('./hoteles.routes');
const reservasRoutes = require('./reservas.routes');
const usuariosRoutes = require('./usuarios.routes');
const { hotelController } = require('../controllers/hotel.controller');
const { reservaController } = require('../controllers/reserva.controller');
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
router.use('/usuarios', usuariosRoutes);

/** Catalogos transversales que consume la web. */
router.get('/servicios', asincrono(reservaController.servicios));
router.get('/pagos', asincrono(reservaController.pagos));
router.get('/clientes', asincrono(reservaController.clientes));
router.delete('/resenas/:id', asincrono(hotelController.eliminarResena));

module.exports = router;
