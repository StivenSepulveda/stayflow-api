'use strict';

require('dotenv').config();

const { crearApp } = require('./app');
const { verificarConexion } = require('./config/database');
const env = require('./config/env');

/** Punto de entrada: verifica la base y levanta el servidor HTTP. */
async function iniciar() {
  try {
    const base = await verificarConexion();
    console.log(`Base de datos conectada: ${base.base} (MySQL ${base.version})`);

    const app = crearApp();
    app.listen(env.PUERTO, () => {
      console.log(`STAYFLOW API escuchando en http://127.0.0.1:${env.PUERTO}/api/v1`);
    });
  } catch (error) {
    console.error('No fue posible iniciar la API:', error.message);
    process.exit(1);
  }
}

iniciar();
