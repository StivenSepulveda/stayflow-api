'use strict';

const { pool } = require('../config/database');
const { reservaRepository } = require('../repositories/reserva.repository');
const { ErrorAplicacion } = require('../utils/ErrorAplicacion');

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS_VALIDOS = ['Pendiente', 'Confirmada', 'Cancelada', 'Finalizada'];

/**
 * Reglas de negocio de las reservas: validacion, calculo del total,
 * verificacion de disponibilidad y cancelacion.
 */
const reservaService = {
  listar(filtros) {
    return reservaRepository.listar(filtros);
  },

  async obtener(idReserva) {
    const reserva = await reservaRepository.obtenerPorId(idReserva);
    if (!reserva) {
      throw new ErrorAplicacion(404, `No existe la reserva ${idReserva}.`);
    }
    return reserva;
  },

  /**
   * Valida los datos de entrada y devuelve el total calculado.
   * @param {object} datos Cuerpo de la peticion.
   */
  async validar(datos) {
    const faltantes = ['idUsuario', 'idHabitacion', 'fechaInicio', 'fechaFin'].filter(
      (campo) => datos[campo] === undefined || datos[campo] === '',
    );

    if (faltantes.length > 0) {
      throw new ErrorAplicacion(400, 'Faltan campos obligatorios.', { faltantes });
    }

    if (!FORMATO_FECHA.test(datos.fechaInicio) || !FORMATO_FECHA.test(datos.fechaFin)) {
      throw new ErrorAplicacion(400, 'Las fechas deben tener el formato AAAA-MM-DD.');
    }

    if (datos.fechaFin <= datos.fechaInicio) {
      throw new ErrorAplicacion(400, 'La fecha de salida debe ser posterior a la de entrada.');
    }

    const habitacion = await reservaRepository.datosHabitacion(datos.idHabitacion);
    if (!habitacion) {
      throw new ErrorAplicacion(404, `No existe la habitacion ${datos.idHabitacion}.`);
    }

    const numPersonas = Number(datos.numPersonas || 1);
    if (numPersonas < 1 || numPersonas > habitacion.capacidad) {
      throw new ErrorAplicacion(
        400,
        `La habitacion admite entre 1 y ${habitacion.capacidad} personas.`,
      );
    }

    const ocupada = await reservaRepository.contarCruce(
      datos.idHabitacion,
      datos.fechaInicio,
      datos.fechaFin,
      datos.idExcluir,
    );
    if (ocupada > 0) {
      throw new ErrorAplicacion(409, 'La habitacion ya esta reservada en ese rango de fechas.');
    }

    const noches = (new Date(datos.fechaFin) - new Date(datos.fechaInicio)) / 86400000;
    const total = noches * Number(habitacion.precio_noche);

    return { habitacion, numPersonas, noches, total };
  },

  /**
   * Crea la reserva y su pago pendiente en una sola transaccion:
   * si el pago falla, la reserva no queda registrada.
   */
  async crear(datos) {
    const { numPersonas, total } = await this.validar(datos);
    const idEstado = await reservaRepository.idEstadoReserva('Pendiente');
    const conexion = await pool.getConnection();

    try {
      await conexion.beginTransaction();

      const idReserva = await reservaRepository.crear(conexion, {
        idUsuario: datos.idUsuario,
        idHabitacion: datos.idHabitacion,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
        numPersonas,
        total,
        idEstado,
      });

      await conexion.query(
        `INSERT INTO pagos (id_reserva, id_metodo_pago, id_estado_pago, total, referencia)
         VALUES (?, ?, ?, ?, ?)`,
        [idReserva, datos.idMetodoPago || 1, 1, total, `API-${idReserva}-${Date.now()}`],
      );

      await conexion.commit();
      return reservaRepository.obtenerPorId(idReserva);
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  },

  /** Actualiza fechas y personas de una reserva que aun no ha sido pagada. */
  async actualizar(idReserva, datos) {
    const reserva = await reservaRepository.obtenerCruda(idReserva);

    if (!reserva) {
      throw new ErrorAplicacion(404, `No existe la reserva ${idReserva}.`);
    }

    if (reserva.estado === 'Finalizada' || reserva.estado === 'Cancelada') {
      throw new ErrorAplicacion(409, 'No se puede modificar una reserva cerrada.');
    }

    const datosCompletos = {
      idUsuario: reserva.id_usuario,
      idHabitacion: reserva.id_habitacion,
      fechaInicio: datos.fechaInicio || reserva.fecha_inicio,
      fechaFin: datos.fechaFin || reserva.fecha_fin,
      numPersonas: datos.numPersonas || reserva.num_personas,
      idExcluir: idReserva,
    };

    const { numPersonas, total } = await this.validar(datosCompletos);

    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();
      await reservaRepository.actualizar(conexion, idReserva, {
        fechaInicio: datosCompletos.fechaInicio,
        fechaFin: datosCompletos.fechaFin,
        numPersonas,
        total,
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }

    return reservaRepository.obtenerPorId(idReserva);
  },

  /** Cancela una reserva sin borrar el registro, para conservar el historial. */
  async cancelar(idReserva) {
    const reserva = await this.obtener(idReserva);

    if (reserva.estado === 'Cancelada') {
      throw new ErrorAplicacion(409, 'La reserva ya estaba cancelada.');
    }

    const idEstado = await reservaRepository.idEstadoReserva('Cancelada');
    await reservaRepository.cambiarEstado(idReserva, idEstado);
    return reservaRepository.obtenerPorId(idReserva);
  },

  /** Devuelve los estados permitidos, util para el front-end. */
  estados() {
    return ESTADOS_VALIDOS;
  },
};

module.exports = { reservaService };
