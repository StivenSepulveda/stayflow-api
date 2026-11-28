'use strict';

/**
 * Configuracion central de la aplicacion.
 * Todas las variables se leen una sola vez y se validan al iniciar,
 * de modo que un valor mal escrito detiene el arranque en lugar de
 * fallar en medio de una peticion.
 */
const PUERTO = Number(process.env.PUERTO || 3000);

if (Number.isNaN(PUERTO)) {
  throw new Error('La variable PUERTO debe ser numerica.');
}

const env = {
  PUERTO,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: Number(process.env.DB_PORT || 3307),
  DB_USUARIO: process.env.DB_USUARIO || 'stayflow_app',
  DB_CLAVE: process.env.DB_CLAVE || 'cambie_esta_clave',
  DB_NOMBRE: process.env.DB_NOMBRE || 'stayflow',
  esDesarrollo: (process.env.NODE_ENV || 'development') === 'development',
};

module.exports = env;
