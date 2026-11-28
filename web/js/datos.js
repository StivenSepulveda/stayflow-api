/**
 * STAYFLOW - Capa de datos del front-end.
 * Concentra las llamadas a la API, el calculo de la tarifa semanal y la
 * cotizacion temporal que viaja entre el detalle, el pago y el recibo.
 */
window.SYFT = window.SYFT || {};

SYFT.rutas = (function () {
  'use strict';

  return {
    prefijo: '',

    /**
     * Convierte la ruta de una imagen en una ruta util para la pagina actual.
     * @param {string} ruta Ruta devuelta por la API o una URL completa.
     * @returns {string} Ruta lista para el atributo src.
     */
    imagen: function (ruta) {
      if (!ruta) {
        return '';
      }
      if (/^https?:\/\//i.test(ruta)) {
        return ruta;
      }
      return SYFT.rutas.prefijo + ruta;
    }
  };
})();

SYFT.api = (function () {
  'use strict';

  var URL_API = 'http://127.0.0.1:3000/api/v1';

  /**
   * Ejecuta una peticion a la API y devuelve solo el contenido util.
   * @param {string} ruta Ruta relativa, por ejemplo /hoteles.
   * @param {Object} [opciones] Metodo y cuerpo de la peticion.
   * @returns {Promise} Promesa con los datos o un error legible.
   */
  function pedir(ruta, opciones) {
    var configuracion = opciones || {};
    var inicio = {
      method: configuracion.method || 'GET',
      headers: { Accept: 'application/json' }
    };

    if (configuracion.body !== undefined) {
      inicio.headers['Content-Type'] = 'application/json';
      inicio.body = JSON.stringify(configuracion.body);
    }

    return fetch(URL_API + ruta, inicio)
      .then(function (respuesta) {
        return respuesta
          .json()
          .catch(function () {
            return null;
          })
          .then(function (cuerpo) {
            if (!respuesta.ok || !cuerpo || cuerpo.ok === false) {
              var mensaje =
                (cuerpo && cuerpo.error && cuerpo.error.mensaje) ||
                'La API respondio con el codigo ' + respuesta.status + '.';
              throw new Error(mensaje);
            }
            return cuerpo.datos;
          });
      })
      .catch(function (error) {
        if (error instanceof TypeError) {
          throw new Error(
            'No se pudo conectar con la API. Verifique que el servidor este en ' +
              URL_API + '.'
          );
        }
        throw error;
      });
  }

  return {
    URL: URL_API,
    pedir: pedir,
    hoteles: function () {
      return pedir('/hoteles');
    },
    hotelesCompletos: function () {
      return pedir('/hoteles/completo');
    },
    hotel: function (id) {
      return pedir('/hoteles/' + id);
    },
    servicios: function () {
      return pedir('/servicios');
    },
    cotizar: function (datos) {
      return pedir('/reservas/cotizar', { method: 'POST', body: datos });
    },
    crearReserva: function (datos) {
      return pedir('/reservas/semanal', { method: 'POST', body: datos });
    },
    recibo: function (id) {
      return pedir('/reservas/' + id + '/recibo');
    },
    reservas: function (consulta) {
      return pedir('/reservas' + (consulta || ''));
    },
    cambiarEstado: function (id, estado) {
      return pedir('/reservas/' + id + '/estado', {
        method: 'PATCH',
        body: { estado: estado }
      });
    },
    pagos: function () {
      return pedir('/pagos');
    },
    clientes: function () {
      return pedir('/clientes');
    },
    consumos: function () {
      return pedir('/reservas/consumos');
    },
    resenasHotel: function (id) {
      return pedir('/hoteles/' + id + '/resenas');
    },
    crearResena: function (id, datos) {
      return pedir('/hoteles/' + id + '/resenas', { method: 'POST', body: datos });
    },
    eliminarResena: function (id) {
      return pedir('/resenas/' + id, { method: 'DELETE' });
    },
    registrar: function (datos) {
      return pedir('/usuarios', { method: 'POST', body: datos });
    }
  };
})();

SYFT.precio = (function () {
  'use strict';

  /**
   * Cuenta los dias entre dos fechas ISO sin depender de la zona horaria.
   * @param {string} inicio Fecha inicial.
   * @param {string} fin Fecha final.
   * @returns {number} Dias completos.
   */
  function diasEntre(inicio, fin) {
    if (!inicio || !fin) {
      return 0;
    }
    var a = String(inicio).slice(0, 10).split('-').map(Number);
    var b = String(fin).slice(0, 10).split('-').map(Number);
    var dias = Math.round(
      (Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000
    );
    return dias > 0 ? dias : 0;
  }

  /**
   * Calcula el desglose de una estancia con tarifa semanal.
   * Menos de siete dias se cobra proporcional; desde siete dias se cobran
   * semanas completas mas los dias extra.
   * @param {Object} opciones Datos del calculo.
   * @returns {Object} Desglose con base, servicios y total.
   */
  function desglose(opciones) {
    var dias = Number(opciones.dias) || 0;
    var semana = Number(opciones.precioSemana) || 0;
    var diaExtra = Number(opciones.precioDiaExtra) || 0;
    var servicios = Number(opciones.servicios) || 0;
    var semanas = 0;
    var extras = 0;
    var base = 0;
    var proporcional = dias > 0 && dias < 7;

    if (proporcional) {
      extras = dias;
      base = Math.round((semana * dias) / 7 / 1000) * 1000;
    } else if (dias >= 7) {
      semanas = Math.floor(dias / 7);
      extras = dias % 7;
      base = semanas * semana + extras * diaExtra;
    }

    return {
      dias: dias,
      semanas: semanas,
      diasExtra: extras,
      proporcional: proporcional,
      base: base,
      totalServicios: servicios,
      total: base + servicios
    };
  }

  return {
    diasEntre: diasEntre,
    desglose: desglose
  };
})();

SYFT.cotizacion = (function () {
  'use strict';

  var CLAVE = 'stayflow.cotizacion';

  return {
    /**
     * Guarda la cotizacion que se usara en el pago.
     * @param {Object} datos Cotizacion completa.
     */
    guardar: function (datos) {
      window.localStorage.setItem(CLAVE, JSON.stringify(datos));
    },

    /**
     * Recupera la cotizacion guardada.
     * @returns {Object|null} Cotizacion o null si no existe.
     */
    leer: function () {
      try {
        var texto = window.localStorage.getItem(CLAVE);
        return texto ? JSON.parse(texto) : null;
      } catch (error) {
        return null;
      }
    },

    /** Elimina la cotizacion guardada. */
    limpiar: function () {
      window.localStorage.removeItem(CLAVE);
    }
  };
})();
