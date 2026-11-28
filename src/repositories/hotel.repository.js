'use strict';

const { pool } = require('../config/database');

const CAMPOS = `
  h.id_hotel, h.nombre, h.direccion, h.ciudad, h.categoria,
  h.telefono, h.email, h.descripcion, h.imagen, h.estado`;

/**
 * Columnas calculadas que acompanan a cada hotel: calificacion promedio,
 * numero de habitaciones y tarifa semanal mas baja.
 */
const CALCULADOS = `
  (SELECT ROUND(AVG(r.calificacion), 1)
     FROM resenas r
          INNER JOIN habitaciones rh ON rh.id_habitacion = r.id_habitacion
    WHERE rh.id_hotel = h.id_hotel AND r.estado = 1) AS calificacion,
  (SELECT COUNT(*)
     FROM habitaciones hc
    WHERE hc.id_hotel = h.id_hotel) AS total_habitaciones,
  (SELECT MIN(hp.precio_semana)
     FROM habitaciones hp
    WHERE hp.id_hotel = h.id_hotel) AS precio_desde`;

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
      SELECT ${CAMPOS}, ${CALCULADOS}
        FROM hotel h
       WHERE ${condiciones.join(' AND ')}
       ORDER BY h.categoria DESC, h.nombre ASC`;

    const [filas] = await pool.query(sql, valores);
    return filas;
  },

  /**
   * Devuelve un hotel con sus habitaciones y sus tarifas.
   * @param {number} idHotel
   */
  async obtenerPorId(idHotel) {
    const [hoteles] = await pool.query(
      `SELECT ${CAMPOS}, ${CALCULADOS} FROM hotel h WHERE h.id_hotel = ?`,
      [idHotel],
    );

    if (hoteles.length === 0) {
      return null;
    }

    const [habitaciones] = await pool.query(
      `SELECT hb.id_habitacion, hb.numero, hb.piso, hb.capacidad,
              hb.precio_noche, hb.precio_semana, hb.precio_dia_extra,
              hb.descripcion,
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

  /** Devuelve todos los hoteles con sus habitaciones (panel administrativo). */
  async listarConHabitaciones() {
    const hoteles = await this.listar();
    const resultado = [];

    for (const hotel of hoteles) {
      const completo = await this.obtenerPorId(hotel.id_hotel);
      resultado.push(completo);
    }

    return resultado;
  },

  /**
   * Lista las resenas activas de las habitaciones de un hotel.
   * @param {number} idHotel
   */
  async listarResenas(idHotel) {
    const [filas] = await pool.query(
      `SELECT r.id_resena, r.id_usuario, r.id_habitacion,
              CONCAT(u.nombres, ' ', u.apellidos) AS autor,
              r.calificacion, r.comentario, r.fecha
         FROM resenas r
              INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
              INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
        WHERE hb.id_hotel = ? AND r.estado = 1
        ORDER BY r.fecha DESC`,
      [idHotel],
    );
    return filas;
  },

  /** Comprueba que una habitacion pertenezca al hotel indicado. */
  async habitacionPertenece(idHabitacion, idHotel) {
    const [filas] = await pool.query(
      'SELECT id_habitacion FROM habitaciones WHERE id_habitacion = ? AND id_hotel = ?',
      [idHabitacion, idHotel],
    );
    return filas.length > 0;
  },

  /**
   * Registra una resena y devuelve la fila creada.
   * @param {{idUsuario:number, idHabitacion:number, calificacion:number, comentario:string}} datos
   */
  async crearResena(datos) {
    const [resultado] = await pool.query(
      `INSERT INTO resenas (id_usuario, id_habitacion, calificacion, comentario)
       VALUES (?, ?, ?, ?)`,
      [datos.idUsuario, datos.idHabitacion, datos.calificacion, datos.comentario],
    );

    const [filas] = await pool.query(
      `SELECT r.id_resena, r.id_usuario, r.id_habitacion,
              CONCAT(u.nombres, ' ', u.apellidos) AS autor,
              r.calificacion, r.comentario, r.fecha
         FROM resenas r
              INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
        WHERE r.id_resena = ?`,
      [resultado.insertId],
    );

    return filas[0];
  },

  /** Elimina logicamente una resena. */
  async eliminarResena(idResena) {
    const [resultado] = await pool.query(
      'UPDATE resenas SET estado = 0 WHERE id_resena = ?',
      [idResena],
    );
    return resultado.affectedRows;
  },
};

module.exports = { hotelRepository };
