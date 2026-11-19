'use strict';

const mysql = require('mysql2/promise');
const env = require('./env');

/**
 * Grupo de conexiones a MySQL. Se crea una sola vez por proceso:
 * abrir una conexion por peticion agotaria el limite del servidor.
 */
const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USUARIO,
  password: env.DB_CLAVE,
  database: env.DB_NOMBRE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  charset: 'utf8mb4',
});

/**
 * Comprueba que el servidor responde y devuelve la version y la base activa.
 * Se usa en el arranque y en el endpoint de salud.
 */
async function verificarConexion() {
  const [filas] = await pool.query('SELECT VERSION() AS version, DATABASE() AS base');
  return filas[0];
}

module.exports = { pool, verificarConexion };
