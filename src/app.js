'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const rutas = require('./routes');
const { noEncontrado, manejadorErrores } = require('./middlewares/error.middleware');

/**
 * Construye la aplicacion Express sin ponerla a escuchar.
 * Separar app de server permite probar la API sin abrir un puerto.
 */
function crearApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use('/api/v1', rutas);

  app.use(noEncontrado);
  app.use(manejadorErrores);

  return app;
}

module.exports = { crearApp };
