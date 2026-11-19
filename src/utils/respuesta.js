'use strict';

/**
 * Respuestas HTTP con la misma forma en todos los endpoints.
 * El cliente siempre recibe { ok, datos } o { ok, error }.
 */

/** Envia una respuesta exitosa con codigo 200. */
function ok(res, datos, meta) {
  const cuerpo = { ok: true, datos };
  if (meta) {
    cuerpo.meta = meta;
  }
  return res.status(200).json(cuerpo);
}

/** Envia una respuesta exitosa con codigo 201. */
function creado(res, datos) {
  return res.status(201).json({ ok: true, datos });
}

/** Envia un error controlado con el codigo indicado. */
function error(res, codigo, mensaje, detalles) {
  const cuerpo = { ok: false, error: { codigo, mensaje } };
  if (detalles) {
    cuerpo.error.detalles = detalles;
  }
  return res.status(codigo).json(cuerpo);
}

module.exports = { ok, creado, error };
