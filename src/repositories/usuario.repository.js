'use strict';

const { pool } = require('../config/database');

/**
 * Hash bcrypt de demostracion. El acceso de la web es simulado, pero el
 * usuario queda registrado con una contrasena valida en la base.
 */
const CLAVE_DEMO = '$2b$12$Q9Yh3n0Jm5Xz8Kp1sV7uWe4rTg6Lb2Cd5Ef8Gh1Ij3Kl6Mn9Op2Q';

/** Consultas de usuarios. */
const usuarioRepository = {
  /**
   * Registra un cliente nuevo y devuelve sus datos publicos.
   * @param {{nombres:string, apellidos:string, email:string}} datos
   */
  async crear(datos) {
    const documento = 'WEB' + String(Date.now()).slice(-9);

    const [resultado] = await pool.query(
      `INSERT INTO usuarios
              (id_tipo_documento, numero_documento, nombres, apellidos, email,
               telefono, id_rol, contrasena)
       VALUES (1, ?, ?, ?, ?, NULL, 1, ?)`,
      [documento, datos.nombres, datos.apellidos, datos.email, CLAVE_DEMO],
    );

    const [filas] = await pool.query(
      `SELECT id_usuario, nombres, apellidos, email, id_rol
         FROM usuarios
        WHERE id_usuario = ?`,
      [resultado.insertId],
    );

    return filas[0];
  },
};

module.exports = { usuarioRepository };
