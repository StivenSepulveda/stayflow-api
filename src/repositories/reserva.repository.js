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

  /** Devuelve las tarifas y la capacidad de una habitacion. */
  async datosHabitacion(idHabitacion) {
    const [filas] = await pool.query(
      `SELECT hb.id_habitacion, hb.id_hotel, hb.numero, hb.capacidad,
              hb.precio_noche, hb.precio_semana, hb.precio_dia_extra,
              th.nombre AS tipo, eh.nombre AS estado
         FROM habitaciones hb
              INNER JOIN tipo_habitacion th
                      ON th.id_tipo_habitacion = hb.id_tipo_habitacion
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

  /** Devuelve el identificador de un estado de pago por nombre. */
  async idEstadoPago(nombre) {
    const [filas] = await pool.query(
      'SELECT id_estado_pago FROM estado_pago WHERE nombre = ?',
      [nombre],
    );
    return filas.length > 0 ? filas[0].id_estado_pago : null;
  },

  /** Comprueba que el usuario exista y este activo. */
  async existeUsuario(idUsuario) {
    const [filas] = await pool.query(
      'SELECT id_usuario FROM usuarios WHERE id_usuario = ? AND estado = 1',
      [idUsuario],
    );
    return filas.length > 0;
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

  /**
   * Registra los servicios adicionales de una reserva.
   * @param {object} conexion Conexion con transaccion activa.
   * @param {number} idReserva
   * @param {Array<{id:number, precio:number}>} servicios
   */
  async insertarServicios(conexion, idReserva, servicios) {
    if (!servicios || servicios.length === 0) {
      return;
    }

    const valores = servicios.map((servicio) => [idReserva, servicio.id, 1, servicio.precio]);
    await conexion.query(
      `INSERT INTO reserva_servicio
              (id_reserva, id_servicio, cantidad, precio_unitario)
       VALUES ?`,
      [valores],
    );
  },

  /**
   * Registra el pago de una reserva dentro de una transaccion.
   * @returns {number} Identificador del pago creado.
   */
  async registrarPago(conexion, datos) {
    const [resultado] = await conexion.query(
      `INSERT INTO pagos (id_reserva, id_metodo_pago, id_estado_pago, total, referencia)
       VALUES (?, ?, ?, ?, ?)`,
      [
        datos.idReserva,
        datos.idMetodoPago,
        datos.idEstadoPago,
        datos.total,
        datos.referencia,
      ],
    );
    return resultado.insertId;
  },

  /** Registra la factura del pago con el IVA desglosado. */
  async registrarFactura(conexion, datos) {
    const [resultado] = await conexion.query(
      `INSERT INTO facturas (id_pago, subtotal, iva, total)
       VALUES (?, ?, ?, ?)`,
      [datos.idPago, datos.subtotal, datos.iva, datos.total],
    );
    return resultado.insertId;
  },

  /** Devuelve la reserva con los datos completos para el recibo. */
  async datosRecibo(idReserva) {
    const [filas] = await pool.query(
      `SELECT r.id_reserva, r.fecha_inicio, r.fecha_fin, r.num_personas,
              r.total, r.fecha_creacion,
              DATEDIFF(r.fecha_fin, r.fecha_inicio) AS dias,
              CONCAT(u.nombres, ' ', u.apellidos) AS cliente, u.email,
              h.nombre AS hotel, h.ciudad, h.direccion, h.imagen,
              hb.numero, hb.capacidad, hb.precio_semana, hb.precio_dia_extra,
              th.nombre AS tipo, er.nombre AS estado
         FROM reservas r
              INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
              INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
              INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
              INNER JOIN tipo_habitacion th
                      ON th.id_tipo_habitacion = hb.id_tipo_habitacion
              INNER JOIN estado_reserva er
                      ON er.id_estado_reserva = r.id_estado_reserva
        WHERE r.id_reserva = ?`,
      [idReserva],
    );
    return filas.length > 0 ? filas[0] : null;
  },

  /** Servicios adicionales cargados a una reserva. */
  async serviciosDeReserva(idReserva) {
    const [filas] = await pool.query(
      `SELECT rs.id_servicio, s.nombre, rs.cantidad, rs.precio_unitario,
              (rs.cantidad * rs.precio_unitario) AS subtotal
         FROM reserva_servicio rs
              INNER JOIN servicio_extra s ON s.id_servicio = rs.id_servicio
        WHERE rs.id_reserva = ?
        ORDER BY s.nombre`,
      [idReserva],
    );
    return filas;
  },

  /** Pago asociado a una reserva, con el metodo y el estado legibles. */
  async pagoDeReserva(idReserva) {
    const [filas] = await pool.query(
      `SELECT p.id_pago, p.total, p.referencia, p.fecha_pago,
              mp.nombre AS metodo, ep.nombre AS estado
         FROM pagos p
              INNER JOIN metodo_pago mp ON mp.id_metodo_pago = p.id_metodo_pago
              INNER JOIN estado_pago ep ON ep.id_estado_pago = p.id_estado_pago
        WHERE p.id_reserva = ?
        ORDER BY p.id_pago DESC
        LIMIT 1`,
      [idReserva],
    );
    return filas.length > 0 ? filas[0] : null;
  },

  /** Factura asociada a un pago. */
  async facturaDePago(idPago) {
    const [filas] = await pool.query(
      `SELECT id_factura, fecha_emision, subtotal, iva, total
         FROM facturas
        WHERE id_pago = ?`,
      [idPago],
    );
    return filas.length > 0 ? filas[0] : null;
  },

  /** Lista los pagos registrados con el cliente y el hotel. */
  async listarPagos(limite) {
    const [filas] = await pool.query(
      `SELECT p.id_pago, p.total, p.referencia, p.fecha_pago,
              mp.nombre AS metodo, ep.nombre AS estado,
              CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
              h.nombre AS hotel
         FROM pagos p
              INNER JOIN reservas r ON r.id_reserva = p.id_reserva
              INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
              INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
              INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
              INNER JOIN metodo_pago mp ON mp.id_metodo_pago = p.id_metodo_pago
              INNER JOIN estado_pago ep ON ep.id_estado_pago = p.id_estado_pago
        ORDER BY p.fecha_pago DESC
        LIMIT ?`,
      [Number(limite || 50)],
    );
    return filas;
  },

  /** Lista los servicios consumidos por las reservas. */
  async listarConsumos(limite) {
    const [filas] = await pool.query(
      `SELECT rs.id_reserva, s.nombre AS servicio, rs.cantidad,
              rs.precio_unitario, (rs.cantidad * rs.precio_unitario) AS monto,
              rs.fecha, hb.numero AS habitacion,
              CONCAT(u.nombres, ' ', u.apellidos) AS cliente
         FROM reserva_servicio rs
              INNER JOIN servicio_extra s ON s.id_servicio = rs.id_servicio
              INNER JOIN reservas r ON r.id_reserva = rs.id_reserva
              INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
              INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
        ORDER BY rs.fecha DESC
        LIMIT ?`,
      [Number(limite || 50)],
    );
    return filas;
  },

  /** Lista los clientes con el numero de reservas y el valor reservado. */
  async listarClientes() {
    const [filas] = await pool.query(
      `SELECT u.id_usuario, CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
              u.email, u.numero_documento,
              COUNT(r.id_reserva) AS reservas,
              COALESCE(SUM(r.total), 0) AS valor_reservado
         FROM usuarios u
              LEFT JOIN reservas r ON r.id_usuario = u.id_usuario
        WHERE u.id_rol = 1
        GROUP BY u.id_usuario, cliente, u.email, u.numero_documento
        ORDER BY reservas DESC, cliente ASC`,
    );
    return filas;
  },
};

module.exports = { reservaRepository };
