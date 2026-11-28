'use strict';

const { reservaService } = require('../services/reserva.service');
const respuesta = require('../utils/respuesta');

/** Controladores de reservas. La logica vive en el servicio. */
const reservaController = {
  /** GET /api/v1/reservas?estado=&idHotel=&limite= */
  async listar(req, res) {
    const { estado, idHotel, limite } = req.query;
    const reservas = await reservaService.listar({
      estado,
      idHotel: idHotel ? Number(idHotel) : undefined,
      limite: limite ? Number(limite) : undefined,
    });
    return respuesta.ok(res, reservas, { total: reservas.length });
  },

  /** GET /api/v1/reservas/:id */
  async obtener(req, res) {
    const reserva = await reservaService.obtener(Number(req.params.id));
    return respuesta.ok(res, reserva);
  },

  /** GET /api/v1/reservas/:id/recibo */
  async recibo(req, res) {
    const recibo = await reservaService.recibo(Number(req.params.id));
    return respuesta.ok(res, recibo);
  },

  /** POST /api/v1/reservas/cotizar */
  async cotizar(req, res) {
    const cotizacion = await reservaService.cotizar(req.body);
    return respuesta.ok(res, cotizacion);
  },

  /** POST /api/v1/reservas/semanal */
  async crearSemanal(req, res) {
    const reserva = await reservaService.crearSemanal(req.body);
    return respuesta.creado(res, reserva);
  },

  /** POST /api/v1/reservas */
  async crear(req, res) {
    const reserva = await reservaService.crear(req.body);
    return respuesta.creado(res, reserva);
  },

  /** PUT /api/v1/reservas/:id */
  async actualizar(req, res) {
    const reserva = await reservaService.actualizar(Number(req.params.id), req.body);
    return respuesta.ok(res, reserva);
  },

  /** PATCH /api/v1/reservas/:id/estado */
  async cambiarEstado(req, res) {
    const reserva = await reservaService.cambiarEstado(
      Number(req.params.id),
      req.body.estado,
    );
    return respuesta.ok(res, reserva);
  },

  /** DELETE /api/v1/reservas/:id (cancelacion logica) */
  async cancelar(req, res) {
    const reserva = await reservaService.cancelar(Number(req.params.id));
    return respuesta.ok(res, reserva);
  },

  /** GET /api/v1/reservas/estados */
  estados(_req, res) {
    return respuesta.ok(res, reservaService.estados());
  },

  /** GET /api/v1/servicios */
  async servicios(_req, res) {
    const servicios = await reservaService.servicios();
    return respuesta.ok(res, servicios, { total: servicios.length });
  },

  /** GET /api/v1/pagos */
  async pagos(req, res) {
    const pagos = await reservaService.pagos(req.query.limite);
    return respuesta.ok(res, pagos, { total: pagos.length });
  },

  /** GET /api/v1/consumos */
  async consumos(req, res) {
    const consumos = await reservaService.consumos(req.query.limite);
    return respuesta.ok(res, consumos, { total: consumos.length });
  },

  /** GET /api/v1/clientes */
  async clientes(_req, res) {
    const clientes = await reservaService.clientes();
    return respuesta.ok(res, clientes, { total: clientes.length });
  },
};

module.exports = { reservaController };
