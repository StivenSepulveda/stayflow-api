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

  /** DELETE /api/v1/reservas/:id (cancelacion logica) */
  async cancelar(req, res) {
    const reserva = await reservaService.cancelar(Number(req.params.id));
    return respuesta.ok(res, reserva);
  },

  /** GET /api/v1/reservas/estados */
  estados(_req, res) {
    return respuesta.ok(res, reservaService.estados());
  },
};

module.exports = { reservaController };
