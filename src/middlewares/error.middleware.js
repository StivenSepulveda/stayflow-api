'use strict';

const { ErrorAplicacion } = require('../utils/ErrorAplicacion');
const respuesta = require('../utils/respuesta');
const env = require('../config/env');

/**
 * Envuelve un controlador asincrono para que cualquier promesa rechazada
 * llegue al manejador de errores sin repetir try/catch en cada ruta.
 * @param {Function} controlador
 * @returns {Function}
 */
function asincrono(controlador) {
  return (req, res, next) => Promise.resolve(controlador(req, res, next)).catch(next);
}

/** Responde 404 cuando ninguna ruta coincide. */
function noEncontrado(req, res) {
  return respuesta.error(res, 404, `La ruta ${req.method} ${req.originalUrl} no existe.`);
}

/**
 * Manejador central de errores. Traduce los errores de MySQL mas frecuentes
 * a mensajes entendibles y oculta el detalle tecnico en produccion.
 */
function manejadorErrores(error, req, res, _next) {
  if (error instanceof ErrorAplicacion) {
    return respuesta.error(res, error.estado, error.message, error.detalles);
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return respuesta.error(res, 409, 'El registro ya existe.', error.sqlMessage);
  }

  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return respuesta.error(res, 400, 'El registro relacionado no existe.', error.sqlMessage);
  }

  if (error.code === 'ECONNREFUSED') {
    return respuesta.error(res, 503, 'No hay conexion con la base de datos.');
  }

  const mensaje = env.esDesarrollo ? error.message : 'Error interno del servidor.';
  return respuesta.error(res, 500, mensaje);
}

module.exports = { asincrono, noEncontrado, manejadorErrores };
