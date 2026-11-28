'use strict';

const { pool } = require('../config/database');
const { reservaRepository } = require('../repositories/reserva.repository');
const { servicioRepository } = require('../repositories/servicio.repository');
const { ErrorAplicacion } = require('../utils/ErrorAplicacion');

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS_VALIDOS = ['Pendiente', 'Confirmada', 'Cancelada', 'Finalizada'];
const IVA = 0.19;

/**
 * Cuenta los dias entre dos fechas en formato AAAA-MM-DD.
 * Se calcula en UTC para que el cambio de horario no altere el resultado.
 * @param {string} inicio
 * @param {string} fin
 * @returns {number} Dias completos.
 */
function diasEntre(inicio, fin) {
  const [a1, m1, d1] = inicio.split('-').map(Number);
  const [a2, m2, d2] = fin.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86400000);
}

/**
 * Calcula la tarifa de una habitacion para una cantidad de dias.
 * Menos de una semana se cobra proporcional; desde siete dias se cobran
 * semanas completas mas los dias extra.
 * @param {{precio_semana:number, precio_dia_extra:number}} habitacion
 * @param {number} dias
 * @returns {{semanas:number, diasExtra:number, base:number, proporcional:boolean}}
 */
function calcularTarifa(habitacion, dias) {
  const semana = Number(habitacion.precio_semana);
  const diaExtra = Number(habitacion.precio_dia_extra);

  if (dias < 7) {
    const base = Math.round((semana * dias) / 7 / 1000) * 1000;
    return { semanas: 0, diasExtra: dias, base, proporcional: true };
  }

  const semanas = Math.floor(dias / 7);
  const diasExtra = dias % 7;
  return {
    semanas,
    diasExtra,
    base: semanas * semana + diasExtra * diaExtra,
    proporcional: false,
  };
}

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

  /** Devuelve el catalogo de servicios adicionales activos. */
  servicios() {
    return servicioRepository.listarActivos();
  },

  pagos(limite) {
    return reservaRepository.listarPagos(limite);
  },

  consumos(limite) {
    return reservaRepository.listarConsumos(limite);
  },

  clientes() {
    return reservaRepository.listarClientes();
  },

  /**
   * Valida los datos de entrada y devuelve el total calculado por noche.
   * Se conserva para los endpoints originales de la API.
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

    const noches = diasEntre(datos.fechaInicio, datos.fechaFin);
    const total = noches * Number(habitacion.precio_noche);

    return { habitacion, numPersonas, noches, total };
  },

  /**
   * Cotiza una estancia con tarifa semanal y servicios adicionales.
   * No escribe en la base: solo valida y devuelve el desglose.
   * @param {object} datos Cuerpo de la peticion.
   */
  async cotizar(datos) {
    const faltantes = ['idHabitacion', 'fechaInicio', 'fechaFin'].filter(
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

    if (habitacion.estado !== 'Disponible') {
      throw new ErrorAplicacion(409, `La habitacion ${habitacion.numero} no esta disponible.`);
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

    const dias = diasEntre(datos.fechaInicio, datos.fechaFin);
    const tarifa = calcularTarifa(habitacion, dias);

    const ids = Array.isArray(datos.servicios)
      ? datos.servicios.map(Number).filter((id) => Number.isInteger(id) && id > 0)
      : [];
    const encontrados = await servicioRepository.buscarPorIds(ids);

    if (ids.length > 0 && encontrados.length !== ids.length) {
      throw new ErrorAplicacion(400, 'Uno de los servicios solicitados no existe o esta inactivo.');
    }

    const servicios = encontrados.map((servicio) => ({
      id: servicio.id_servicio,
      nombre: servicio.nombre,
      precio: Number(servicio.precio),
    }));

    const totalServicios = servicios.reduce(
      (suma, servicio) => suma + servicio.precio,
      0,
    );

    return {
      habitacion,
      fechaInicio: datos.fechaInicio,
      fechaFin: datos.fechaFin,
      dias,
      semanas: tarifa.semanas,
      diasExtra: tarifa.diasExtra,
      proporcional: tarifa.proporcional,
      numPersonas,
      base: tarifa.base,
      servicios,
      totalServicios,
      total: tarifa.base + totalServicios,
    };
  },

  /**
   * Crea la reserva semanal, sus servicios y el pago en una sola
   * transaccion. Si algo falla no queda ningun registro a medias.
   * @param {object} datos Cuerpo de la peticion.
   */
  async crearSemanal(datos) {
    if (!datos.idUsuario) {
      throw new ErrorAplicacion(400, 'Falta el usuario de la reserva.');
    }

    const existe = await reservaRepository.existeUsuario(Number(datos.idUsuario));
    if (!existe) {
      throw new ErrorAplicacion(404, `No existe el usuario ${datos.idUsuario}.`);
    }

    const cotizacion = await this.cotizar(datos);
    const idEstado = await reservaRepository.idEstadoReserva('Confirmada');
    const idEstadoPago = await reservaRepository.idEstadoPago('Completado');
    const conexion = await pool.getConnection();

    try {
      await conexion.beginTransaction();

      const idReserva = await reservaRepository.crear(conexion, {
        idUsuario: Number(datos.idUsuario),
        idHabitacion: cotizacion.habitacion.id_habitacion,
        fechaInicio: cotizacion.fechaInicio,
        fechaFin: cotizacion.fechaFin,
        numPersonas: cotizacion.numPersonas,
        total: cotizacion.total,
        idEstado,
      });

      await reservaRepository.insertarServicios(conexion, idReserva, cotizacion.servicios);

      const idPago = await reservaRepository.registrarPago(conexion, {
        idReserva,
        idMetodoPago: Number(datos.idMetodoPago || 1),
        idEstadoPago,
        total: cotizacion.total,
        referencia: `WEB-${idReserva}-${Date.now()}`,
      });

      const subtotal = Number((cotizacion.total / (1 + IVA)).toFixed(2));
      const iva = Number((cotizacion.total - subtotal).toFixed(2));
      await reservaRepository.registrarFactura(conexion, {
        idPago,
        subtotal,
        iva,
        total: cotizacion.total,
      });

      await conexion.commit();
      return this.recibo(idReserva);
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  },

  /**
   * Devuelve el recibo completo de una reserva: datos, servicios,
   * pago y factura.
   * @param {number} idReserva
   */
  async recibo(idReserva) {
    const datos = await reservaRepository.datosRecibo(idReserva);
    if (!datos) {
      throw new ErrorAplicacion(404, `No existe la reserva ${idReserva}.`);
    }

    const servicios = await reservaRepository.serviciosDeReserva(idReserva);
    const pago = await reservaRepository.pagoDeReserva(idReserva);
    const factura = pago ? await reservaRepository.facturaDePago(pago.id_pago) : null;

    const totalServicios = servicios.reduce(
      (suma, servicio) => suma + Number(servicio.subtotal),
      0,
    );
    const total = Number(datos.total);
    const dias = Number(datos.dias);
    const tarifa = calcularTarifa(datos, dias);

    return {
      idReserva: datos.id_reserva,
      estado: datos.estado,
      fechaCreacion: datos.fecha_creacion,
      cliente: datos.cliente,
      email: datos.email,
      hotel: {
        nombre: datos.hotel,
        ciudad: datos.ciudad,
        direccion: datos.direccion,
        imagen: datos.imagen,
      },
      habitacion: {
        numero: datos.numero,
        tipo: datos.tipo,
        capacidad: datos.capacidad,
        precioSemana: Number(datos.precio_semana),
        precioDiaExtra: Number(datos.precio_dia_extra),
      },
      fechaInicio: datos.fecha_inicio,
      fechaFin: datos.fecha_fin,
      dias,
      semanas: tarifa.semanas,
      diasExtra: tarifa.diasExtra,
      proporcional: tarifa.proporcional,
      numPersonas: datos.num_personas,
      base: Number((total - totalServicios).toFixed(2)),
      servicios,
      totalServicios,
      total,
      pago,
      factura,
    };
  },

  /**
   * Crea una reserva por noche con el modelo original de la API.
   * Se conserva sin cambios para no romper la coleccion de Postman.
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

  /**
   * Cambia el estado de una reserva y devuelve el recibo actualizado.
   * @param {number} idReserva
   * @param {string} estado Pendiente, Confirmada, Cancelada o Finalizada.
   */
  async cambiarEstado(idReserva, estado) {
    if (!ESTADOS_VALIDOS.includes(estado)) {
      throw new ErrorAplicacion(
        400,
        `El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`,
      );
    }

    const reserva = await this.obtener(idReserva);
    if (reserva.estado === estado) {
      throw new ErrorAplicacion(409, `La reserva ya esta en estado ${estado}.`);
    }

    const idEstado = await reservaRepository.idEstadoReserva(estado);
    await reservaRepository.cambiarEstado(idReserva, idEstado);
    return this.recibo(idReserva);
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

module.exports = { reservaService, calcularTarifa, diasEntre };
