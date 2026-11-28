'use strict';

const { hotelRepository } = require('../repositories/hotel.repository');
const respuesta = require('../utils/respuesta');
const { ErrorAplicacion } = require('../utils/ErrorAplicacion');

/** Controladores de hoteles: traducen HTTP a llamadas del repositorio. */
const hotelController = {
  /** GET /api/v1/hoteles?ciudad=&categoria= */
  async listar(req, res) {
    const { ciudad, categoria } = req.query;
    const hoteles = await hotelRepository.listar({
      ciudad,
      categoria: categoria ? Number(categoria) : undefined,
    });
    return respuesta.ok(res, hoteles, { total: hoteles.length });
  },

  /** GET /api/v1/hoteles/completo (panel administrativo) */
  async completo(_req, res) {
    const hoteles = await hotelRepository.listarConHabitaciones();
    return respuesta.ok(res, hoteles, { total: hoteles.length });
  },

  /** GET /api/v1/hoteles/:id */
  async obtener(req, res) {
    const hotel = await hotelRepository.obtenerPorId(Number(req.params.id));
    if (!hotel) {
      throw new ErrorAplicacion(404, `No existe el hotel ${req.params.id}.`);
    }
    return respuesta.ok(res, hotel);
  },

  /** GET /api/v1/hoteles/:id/resenas */
  async resenas(req, res) {
    const resenas = await hotelRepository.listarResenas(Number(req.params.id));
    return respuesta.ok(res, resenas, { total: resenas.length });
  },

  /** POST /api/v1/hoteles/:id/resenas */
  async crearResena(req, res) {
    const idHotel = Number(req.params.id);
    const { idUsuario, idHabitacion, calificacion, comentario } = req.body;

    if (!idUsuario || !idHabitacion) {
      throw new ErrorAplicacion(400, 'Faltan el usuario o la habitación de la reseña.');
    }

    const valor = Number(calificacion);
    if (!Number.isInteger(valor) || valor < 1 || valor > 5) {
      throw new ErrorAplicacion(400, 'La calificación debe estar entre 1 y 5.');
    }

    const texto = String(comentario || '').trim();
    if (texto.length < 10) {
      throw new ErrorAplicacion(400, 'El comentario debe tener al menos 10 caracteres.');
    }

    const pertenece = await hotelRepository.habitacionPertenece(
      Number(idHabitacion),
      idHotel,
    );
    if (!pertenece) {
      throw new ErrorAplicacion(400, 'La habitación no pertenece al hotel indicado.');
    }

    const resena = await hotelRepository.crearResena({
      idUsuario: Number(idUsuario),
      idHabitacion: Number(idHabitacion),
      calificacion: valor,
      comentario: texto,
    });

    return respuesta.creado(res, resena);
  },

  /** DELETE /api/v1/resenas/:id */
  async eliminarResena(req, res) {
    const afectadas = await hotelRepository.eliminarResena(Number(req.params.id));
    if (afectadas === 0) {
      throw new ErrorAplicacion(404, `No existe la reseña ${req.params.id}.`);
    }
    return respuesta.ok(res, { eliminada: true });
  },
};

module.exports = { hotelController };
