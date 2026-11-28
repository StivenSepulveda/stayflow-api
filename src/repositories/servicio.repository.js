'use strict';

const { pool } = require('../config/database');

/** Consultas del catalogo de servicios adicionales. */
const servicioRepository = {
  /** Lista los servicios activos, del mas economico al mas costoso. */
  async listarActivos() {
    const [filas] = await pool.query(
      `SELECT id_servicio, nombre, descripcion, precio
         FROM servicio_extra
        WHERE estado = 1
        ORDER BY precio ASC, nombre ASC`,
    );
    return filas;
  },

  /**
   * Devuelve los servicios activos cuyos identificadores se reciben.
   * @param {Array<number>} ids Identificadores solicitados.
   */
  async buscarPorIds(ids) {
    if (!ids || ids.length === 0) {
      return [];
    }

    const [filas] = await pool.query(
      `SELECT id_servicio, nombre, precio
         FROM servicio_extra
        WHERE estado = 1 AND id_servicio IN (?)`,
      [ids],
    );
    return filas;
  },
};

module.exports = { servicioRepository };
