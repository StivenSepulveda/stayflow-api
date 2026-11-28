'use strict';

const { usuarioRepository } = require('../repositories/usuario.repository');
const respuesta = require('../utils/respuesta');
const { ErrorAplicacion } = require('../utils/ErrorAplicacion');

const CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Controladores de usuarios. */
const usuarioController = {
  /**
   * POST /api/v1/usuarios
   * Registra un cliente desde el modal de la web.
   */
  async crear(req, res) {
    const nombres = String(req.body.nombres || '').trim();
    const apellidos = String(req.body.apellidos || '').trim() || 'Sin apellido';
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!nombres) {
      throw new ErrorAplicacion(400, 'Escriba el nombre del cliente.');
    }

    if (!CORREO.test(email)) {
      throw new ErrorAplicacion(400, 'Escriba un correo electrónico válido.');
    }

    let usuario;
    try {
      usuario = await usuarioRepository.crear({ nombres, apellidos, email });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ErrorAplicacion(
          409,
          'El correo ya está registrado. Use la opción Iniciar sesión.',
        );
      }
      throw error;
    }

    return respuesta.creado(res, {
      idUsuario: usuario.id_usuario,
      nombre: `${usuario.nombres} ${usuario.apellidos}`.trim(),
      correo: usuario.email,
      rol: 'cliente',
    });
  },
};

module.exports = { usuarioController };
