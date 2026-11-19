/**
 * STAYFLOW - Arranque comun de las pantallas.
 * Resuelve la sesion del usuario, monta la barra de navegacion y el pie,
 * y aplica las reglas de visibilidad por rol.
 */
window.SYFT = window.SYFT || {};

SYFT.sesion = (function () {
  'use strict';

  var CLAVE = 'stayflow.sesion';
  var SESION_INVITADA = {
    nombre: 'Juan Pérez',
    correo: 'juan.perez@correo.com',
    rol: 'cliente'
  };

  /**
   * Lee la sesion guardada en el navegador.
   * @returns {Object} Sesion activa; si no existe, la de invitado.
   */
  function obtener() {
    try {
      var texto = window.localStorage.getItem(CLAVE);
      return texto ? JSON.parse(texto) : Object.assign({}, SESION_INVITADA);
    } catch (error) {
      return Object.assign({}, SESION_INVITADA);
    }
  }

  /**
   * Guarda la sesion del usuario.
   * @param {Object} sesion Datos de la sesion.
   * @returns {void}
   */
  function guardar(sesion) {
    window.localStorage.setItem(CLAVE, JSON.stringify(sesion));
  }

  /**
   * Elimina la sesion guardada.
   * @returns {void}
   */
  function cerrar() {
    window.localStorage.removeItem(CLAVE);
  }

  /**
   * Indica si el usuario es administrador.
   * @returns {boolean} true para administradores.
   */
  function esAdmin() {
    return obtener().rol === 'admin';
  }

  /**
   * Indica si el usuario puede modificar un contenido propio.
   * El administrador puede todo; el cliente solo lo suyo.
   * @param {string} propietario Nombre del autor del contenido.
   * @returns {boolean} true si tiene permiso.
   */
  function puedeModificar(propietario) {
    var sesion = obtener();
    return sesion.rol === 'admin' || sesion.nombre === propietario;
  }

  return {
    obtener: obtener,
    guardar: guardar,
    cerrar: cerrar,
    esAdmin: esAdmin,
    puedeModificar: puedeModificar
  };
})();

SYFT.pagina = (function () {
  'use strict';

  var componentes = SYFT.componentes;

  /**
   * Monta la estructura comun de una pantalla.
   * @param {Object} [opciones] Configuracion de la pantalla.
   * @param {string} [opciones.prefijo] Ruta relativa a la raiz del sitio ("" o "../").
   * @param {string} [opciones.titulo] Titulo de la barra.
   * @param {string} [opciones.enlaceMarca] Destino al pulsar la marca.
   * @returns {void}
   */
  function iniciar(opciones) {
    var configuracion = opciones || {};
    var prefijo = configuracion.prefijo || '';
    var sesion = SYFT.sesion.obtener();

    componentes.montar(
      '[data-componente="barra"]',
      componentes.crearBarraNavegacion({
        titulo: configuracion.titulo || 'STAYFLOW',
        enlaceMarca: prefijo + (configuracion.enlaceMarca || 'index.html'),
        usuario: sesion.nombre,
        rol: sesion.rol === 'admin' ? 'Administrador' : 'Cliente',
        enlaceSalir: prefijo + 'login.html',
        rutaLogo: prefijo + 'imgs/Logo.png'
      })
    );

    componentes.montar('[data-componente="pie"]', componentes.crearPiePagina());

    aplicarRol(sesion.rol);
  }

  /**
   * Oculta o muestra los bloques reservados a un rol.
   * @param {string} rol Rol activo.
   * @returns {void}
   */
  function aplicarRol(rol) {
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-solo-admin]'),
      function (elemento) {
        elemento.hidden = rol !== 'admin';
      }
    );
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-solo-cliente]'),
      function (elemento) {
        elemento.hidden = rol === 'admin';
      }
    );
  }

  /**
   * Redirige a otra pantalla usando rutas relativas.
   * @param {string} destino Ruta de destino.
   * @returns {void}
   */
  function ir(destino) {
    window.location.href = destino;
  }

  return {
    iniciar: iniciar,
    aplicarRol: aplicarRol,
    ir: ir
  };
})();
