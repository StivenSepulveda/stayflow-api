'use strict';

const { Router } = require('express');
const { hotelController } = require('../controllers/hotel.controller');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

router.get('/', asincrono(hotelController.listar));
router.get('/:id', asincrono(hotelController.obtener));

module.exports = router;
