'use strict';

const { pool } = require('../config/database');

const SELECT_BASE = `
  SELECT r.id_reserva,
         CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
         u.email,
         h.nombre AS hotel,
         hb.numero AS habitacion,
         r.fecha_inicio,
         r.fecha_fin,
         DATEDIFF(r.fecha_fin, r.fecha_inicio) AS noches,
         r.num_personas,
         r.total,
         er.nombre AS estado
    FROM reservas r
         INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
         INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
         INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
         INNER JOIN estado_reserva er ON er.id_estado_reserva = r.id_estado_reserva`;

/** Consultas de reservas. Todo el SQL del modulo vive aqui. */
const reservaRepository = {
  /**
   * Lista reservas con filtros opcionales de estado y hotel.
   * @param {{estado?: string, idHotel?: number, limite?: number}} filtros
   */
  async listar(filtros = {}) {
    const condiciones = [];
    const valores = [];

    if (filtros.estado) {
      condiciones.push('er.nombre = ?');
      valores.push(filtros.estado);
    }
    if (filtros.idHotel) {
      condiciones.push('h.id_hotel = ?');
      valores.push(filtros.idHotel);
    }

    const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
    const limite = Number(filtros.limite || 50);

    const sql = `${SELECT_BASE} ${where} ORDER BY r.fecha_inicio DESC LIMIT ?`;
    valores.push(limite);

    const [filas] = await pool.query(sql, valores);
    return filas;
  },

  /** Devuelve una reserva por su identificador o null si no existe. */
  async obtenerPorId(idReserva) {
    const [filas] = await pool.query(`${SELECT_BASE} WHERE r.id_reserva = ?`, [idReserva]);
    return filas.length > 0 ? filas[0] : null;
  },

  /**
   * Devuelve la fila de la tabla reservas sin unir, con las llaves
   * necesarias para validar una modificacion.
   */
  async obtenerCruda(idReserva) {
    const [filas] = await pool.query(
      `SELECT r.id_reserva, r.id_usuario, r.id_habitacion, r.fecha_inicio, r.fecha_fin,
              r.num_personas, r.total, er.nombre AS estado
         FROM reservas r
              INNER JOIN estado_reserva er ON er.id_estado_reserva = r.id_estado_reserva
        WHERE r.id_reserva = ?`,
      [idReserva],
    );
    return filas.length > 0 ? filas[0] : null;
  },

  /** Devuelve el precio por noche y la capacidad de una habitacion. */
  async datosHabitacion(idHabitacion) {
    const [filas] = await pool.query(
      `SELECT hb.id_habitacion, hb.id_hotel, hb.numero, hb.capacidad,
              hb.precio_noche, eh.nombre AS estado
         FROM habitaciones hb
              INNER JOIN estado_habitacion eh
                      ON eh.id_estado_habitacion = hb.id_estado_habitacion
        WHERE hb.id_habitacion = ?`,
      [idHabitacion],
    );
    return filas.length > 0 ? filas[0] : null;
  },

  /**
   * Cuenta las reservas vigentes que se cruzan con un rango de fechas.
   * Dos rangos se cruzan cuando el inicio de uno es anterior al fin del otro.
   * @param {number} idHabitacion
   * @param {string} fechaInicio
   * @param {string} fechaFin
   * @param {number} [idExcluir] Reserva que se esta editando y no debe contarse.
   */
  async contarCruce(idHabitacion, fechaInicio, fechaFin, idExcluir) {
    const [filas] = await pool.query(
      `SELECT COUNT(*) AS total
         FROM reservas r
              INNER JOIN estado_reserva er
                      ON er.id_estado_reserva = r.id_estado_reserva
        WHERE r.id_habitacion = ?
          AND er.nombre IN ('Pendiente', 'Confirmada')
          AND r.fecha_inicio < ?
          AND r.fecha_fin > ?
          AND (? IS NULL OR r.id_reserva <> ?)`,
      [idHabitacion, fechaFin, fechaInicio, idExcluir || null, idExcluir || null],
    );
    return filas[0].total;
  },

  /** Devuelve el identificador del estado por nombre. */
  async idEstadoReserva(nombre) {
    const [filas] = await pool.query(
      'SELECT id_estado_reserva FROM estado_reserva WHERE nombre = ?',
      [nombre],
    );
    return filas.length > 0 ? filas[0].id_estado_reserva : null;
  },

  /**
   * Inserta una reserva dentro de una transaccion ya abierta.
   * @param {object} conexion Conexion del pool con transaccion activa.
   */
  async crear(conexion, datos) {
    const [resultado] = await conexion.query(
      `INSERT INTO reservas (id_usuario, id_habitacion, fecha_inicio, fecha_fin,
                             num_personas, total, id_estado_reserva)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        datos.idUsuario,
        datos.idHabitacion,
        datos.fechaInicio,
        datos.fechaFin,
        datos.numPersonas,
        datos.total,
        datos.idEstado,
      ],
    );
    return resultado.insertId;
  },

  /** Actualiza las fechas y el numero de personas de una reserva pendiente. */
  async actualizar(conexion, idReserva, datos) {
    const [resultado] = await conexion.query(
      `UPDATE reservas
          SET fecha_inicio = ?, fecha_fin = ?, num_personas = ?, total = ?
        WHERE id_reserva = ?`,
      [datos.fechaInicio, datos.fechaFin, datos.numPersonas, datos.total, idReserva],
    );
    return resultado.affectedRows;
  },

  /** Cambia el estado de una reserva. */
  async cambiarEstado(idReserva, idEstado) {
    const [resultado] = await pool.query(
      'UPDATE reservas SET id_estado_reserva = ? WHERE id_reserva = ?',
      [idEstado, idReserva],
    );
    return resultado.affectedRows;
  },
};

module.exports = { reservaRepository };
