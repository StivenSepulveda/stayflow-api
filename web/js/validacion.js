/**
 * STAYFLOW - Reglas de validacion del front-end.
 * Cada funcion devuelve true o false y no muestra mensajes; la
 * presentacion del error queda en marcarError y limpiarError.
 */
window.SYFT = window.SYFT || {};

SYFT.validacion = (function () {
  'use strict';

  /**
   * Verifica que un texto tenga contenido.
   * @param {string} valor Texto a evaluar.
   * @returns {boolean} true si no esta vacio.
   */
  function requerido(valor) {
    return String(valor || '').trim().length > 0;
  }

  /**
   * Valida un correo electronico con una expresion simple.
   * @param {string} valor Correo.
   * @returns {boolean} Resultado de la validacion.
   */
  function correo(valor) {
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(valor || '').trim());
  }

  /**
   * Comprueba que un texto sea una fecha ISO real.
   * @param {string} valor Fecha en formato aaaa-mm-dd.
   * @returns {boolean} Resultado de la validacion.
   */
  function fecha(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(valor || ''))) {
      return false;
    }
    var prueba = new Date(valor + 'T00:00:00');
    return !isNaN(prueba.getTime());
  }

  /**
   * Verifica que la salida sea posterior a la entrada.
   * @param {string} entrada Fecha de llegada.
   * @param {string} salida Fecha de salida.
   * @returns {boolean} true si el rango es utilizable.
   */
  function rangoFechas(entrada, salida) {
    return fecha(entrada) && fecha(salida) && salida > entrada;
  }

  /**
   * Valida un numero de tarjeta de 13 a 19 digitos.
   * @param {string} valor Numero escrito por el usuario.
   * @returns {boolean} Resultado de la validacion.
   */
  function tarjeta(valor) {
    return /^\d{13,19}$/.test(String(valor || '').replace(/\s+/g, ''));
  }

  /**
   * Valida un documento de identidad numerico de 6 a 12 digitos.
   * @param {string} valor Documento.
   * @returns {boolean} Resultado de la validacion.
   */
  function documento(valor) {
    return /^\d{6,12}$/.test(String(valor || '').trim());
  }

  /**
   * Marca un campo con error y escribe el mensaje.
   * @param {HTMLElement} control Elemento input o select.
   * @param {string} mensaje Texto que vera el usuario.
   * @returns {void}
   */
  function marcarError(control, mensaje) {
    var contenedor = control.closest('.campo');
    if (!contenedor) {
      return;
    }
    contenedor.classList.add('campo--error');
    var caja = contenedor.querySelector('.campo__error');
    if (caja) {
      caja.textContent = mensaje;
    }
    control.setAttribute('aria-invalid', 'true');
  }

  /**
   * Quita el estado de error de un campo.
   * @param {HTMLElement} control Elemento input o select.
   * @returns {void}
   */
  function limpiarError(control) {
    var contenedor = control.closest('.campo');
    if (contenedor) {
      contenedor.classList.remove('campo--error');
    }
    control.removeAttribute('aria-invalid');
  }

  /**
   * Limpia los errores de todos los campos de un formulario.
   * @param {HTMLElement} formulario Formulario a limpiar.
   * @returns {void}
   */
  function limpiarFormulario(formulario) {
    Array.prototype.forEach.call(
      formulario.querySelectorAll('.campo--error'),
      function (campo) {
        campo.classList.remove('campo--error');
      }
    );
  }

  return {
    requerido: requerido,
    correo: correo,
    fecha: fecha,
    rangoFechas: rangoFechas,
    tarjeta: tarjeta,
    documento: documento,
    marcarError: marcarError,
    limpiarError: limpiarError,
    limpiarFormulario: limpiarFormulario
  };
})();
