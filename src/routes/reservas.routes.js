'use strict';

const { Router } = require('express');
const { reservaController } = require('../controllers/reserva.controller');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

router.get('/estados', reservaController.estados);
router.get('/', asincrono(reservaController.listar));
router.get('/:id', asincrono(reservaController.obtener));
router.post('/', asincrono(reservaController.crear));
router.put('/:id', asincrono(reservaController.actualizar));
router.delete('/:id', asincrono(reservaController.cancelar));

module.exports = router;
