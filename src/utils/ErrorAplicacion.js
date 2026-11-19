'use strict';

/**
 * Errores de negocio con codigo HTTP asociado.
 * Permiten lanzar desde cualquier capa y responder en un solo lugar.
 */
class ErrorAplicacion extends Error {
  /**
   * @param {number} estado Codigo HTTP que se enviara al cliente.
   * @param {string} mensaje Texto para el usuario de la API.
   * @param {object} [detalles] Informacion adicional del error.
   */
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.name = 'ErrorAplicacion';
    this.estado = estado;
    this.detalles = detalles;
  }
}

module.exports = { ErrorAplicacion };
