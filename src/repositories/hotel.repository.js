'use strict';

const { pool } = require('../config/database');

const CAMPOS = `
  h.id_hotel, h.nombre, h.direccion, h.ciudad, h.categoria,
  h.telefono, h.email, h.descripcion, h.estado`;

/**
 * Consultas de hoteles. El repositorio solo contiene SQL:
 * no valida ni decide, eso corresponde al servicio.
 */
const hotelRepository = {
  /**
   * Lista los hoteles activos, opcionalmente filtrados por ciudad.
   * @param {{ciudad?: string, categoria?: number}} filtros
   */
  async listar(filtros = {}) {
    const condiciones = ['h.estado = 1'];
    const valores = [];

    if (filtros.ciudad) {
      condiciones.push('h.ciudad = ?');
      valores.push(filtros.ciudad);
    }
    if (filtros.categoria) {
      condiciones.push('h.categoria = ?');
      valores.push(filtros.categoria);
    }

    const sql = `
      SELECT ${CAMPOS}
        FROM hotel h
       WHERE ${condiciones.join(' AND ')}
       ORDER BY h.categoria DESC, h.nombre ASC`;

    const [filas] = await pool.query(sql, valores);
    return filas;
  },

  /**
   * Devuelve un hotel con sus habitaciones disponibles.
   * @param {number} idHotel
   */
  async obtenerPorId(idHotel) {
    const [hoteles] = await pool.query(
      `SELECT ${CAMPOS} FROM hotel h WHERE h.id_hotel = ?`,
      [idHotel],
    );

    if (hoteles.length === 0) {
      return null;
    }

    const [habitaciones] = await pool.query(
      `SELECT hb.id_habitacion, hb.numero, hb.piso, hb.capacidad, hb.precio_noche,
              th.nombre AS tipo, eh.nombre AS estado
         FROM habitaciones hb
              INNER JOIN tipo_habitacion th ON th.id_tipo_habitacion = hb.id_tipo_habitacion
              INNER JOIN estado_habitacion eh ON eh.id_estado_habitacion = hb.id_estado_habitacion
        WHERE hb.id_hotel = ?
        ORDER BY hb.piso, hb.numero`,
      [idHotel],
    );

    return { ...hoteles[0], habitaciones };
  },
};

module.exports = { hotelRepository };
