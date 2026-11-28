'use strict';

const { Router } = require('express');
const { hotelController } = require('../controllers/hotel.controller');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

router.get('/', asincrono(hotelController.listar));
router.get('/completo', asincrono(hotelController.completo));
router.get('/:id/resenas', asincrono(hotelController.resenas));
router.post('/:id/resenas', asincrono(hotelController.crearResena));
router.get('/:id', asincrono(hotelController.obtener));

module.exports = router;
