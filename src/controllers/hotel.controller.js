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

  /** GET /api/v1/hoteles/:id */
  async obtener(req, res) {
    const hotel = await hotelRepository.obtenerPorId(Number(req.params.id));
    if (!hotel) {
      throw new ErrorAplicacion(404, `No existe el hotel ${req.params.id}.`);
    }
    return respuesta.ok(res, hotel);
  },
};

module.exports = { hotelController };
