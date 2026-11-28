'use strict';

const { Router } = require('express');
const { usuarioController } = require('../controllers/usuario.controller');
const { asincrono } = require('../middlewares/error.middleware');

const router = Router();

router.post('/', asincrono(usuarioController.crear));

module.exports = router;
