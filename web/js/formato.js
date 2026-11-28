/**
 * STAYFLOW - Utilidades de formato.
 * Convierte valores de negocio (fechas ISO, montos) en texto listo
 * para la interfaz. No modifica los datos, solo los presenta.
 */
window.SYFT = window.SYFT || {};

SYFT.formato = (function () {
  'use strict';

  var formatoMoneda = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  });

  /**
   * Devuelve un monto en pesos colombianos sin decimales.
   * @param {number} valor Monto en pesos.
   * @returns {string} Texto formateado, por ejemplo "$ 750.000".
   */
  function precio(valor) {
    return formatoMoneda.format(Number(valor) || 0).replace(/\u00a0/g, ' ');
  }

  /**
   * Convierte una fecha ISO (aaaa-mm-dd) al formato dd/mm/aaaa.
   * @param {string} iso Fecha en formato ISO.
   * @returns {string} Fecha corta.
   */
  function fechaCorta(iso) {
    if (!iso) {
      return '';
    }
    var partes = String(iso).slice(0, 10).split('-');
    return partes.length === 3 ? partes[2] + '/' + partes[1] + '/' + partes[0] : iso;
  }

  /**
   * Convierte una fecha ISO a texto largo en espanol.
   * @param {string} iso Fecha en formato ISO.
   * @returns {string} Por ejemplo "10 de diciembre de 2025".
   */
  function fechaLarga(iso) {
    var fecha = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    if (isNaN(fecha.getTime())) {
      return '';
    }
    return fecha.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  /**
   * Calcula las noches entre dos fechas ISO.
   * @param {string} entrada Fecha de llegada.
   * @param {string} salida Fecha de salida.
   * @returns {number} Numero de noches; 0 si el rango no es valido.
   */
  function noches(entrada, salida) {
    var inicio = new Date(entrada + 'T00:00:00');
    var fin = new Date(salida + 'T00:00:00');
    if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) {
      return 0;
    }
    var dias = Math.round((fin - inicio) / 86400000);
    return dias > 0 ? dias : 0;
  }

  /**
   * Convierte una fecha y hora a texto corto en espanol.
   * @param {string} valor Fecha en formato ISO o de MySQL.
   * @returns {string} Por ejemplo "27/11/2026, 20:53".
   */
  function fechaHora(valor) {
    if (!valor) {
      return '';
    }
    var fecha = new Date(String(valor).replace(' ', 'T'));
    if (isNaN(fecha.getTime())) {
      return String(valor);
    }
    return fecha.toLocaleString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Toma las iniciales de un nombre para el avatar de las resenas.
   * @param {string} nombre Nombre completo.
   * @returns {string} Una o dos letras en mayuscula.
   */
  function iniciales(nombre) {
    var partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    var primera = partes[0].charAt(0);
    var segunda = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
    return (primera + segunda).toUpperCase();
  }

  /**
   * Convierte un numero en estrella llena / vacia para calificaciones.
   * @param {number} calificacion Valor de 1 a 5.
   * @returns {string} Cinco simbolos.
   */
  function estrellas(calificacion) {
    var llenas = Math.max(0, Math.min(5, Math.round(Number(calificacion) || 0)));
    return '★★★★★'.slice(0, llenas) + '☆☆☆☆☆'.slice(0, 5 - llenas);
  }

  return {
    precio: precio,
    fechaCorta: fechaCorta,
    fechaLarga: fechaLarga,
    fechaHora: fechaHora,
    noches: noches,
    iniciales: iniciales,
    estrellas: estrellas
  };
})();
