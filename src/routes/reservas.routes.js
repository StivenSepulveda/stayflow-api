'use strict';

const { Router } = require('express');
const { reservaController } = require('../controllers/reserva.controller');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

router.get('/estados', reservaController.estados);
router.get('/consumos', asincrono(reservaController.consumos));
router.post('/cotizar', asincrono(reservaController.cotizar));
router.post('/semanal', asincrono(reservaController.crearSemanal));

router.get('/', asincrono(reservaController.listar));
router.post('/', asincrono(reservaController.crear));

router.get('/:id/recibo', asincrono(reservaController.recibo));
router.patch('/:id/estado', asincrono(reservaController.cambiarEstado));
router.get('/:id', asincrono(reservaController.obtener));
router.put('/:id', asincrono(reservaController.actualizar));
router.delete('/:id', asincrono(reservaController.cancelar));

module.exports = router;
