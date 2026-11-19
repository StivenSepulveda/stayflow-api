/**
 * STAYFLOW - Capa de datos del front-end.
 * Mantiene los datos de demostracion y la unica formula de calculo
 * del total de una reserva. Si la API del proyecto esta disponible,
 * la usa para la lista de hoteles; si no, conserva los datos locales.
 */
window.SYFT = window.SYFT || {};

SYFT.datos = (function () {
  'use strict';

  var URL_API = 'http://127.0.0.1:3000/api/v1';

  /**
   * Interruptor de integracion con la API.
   * Se deja en false para que la maqueta funcione sin servidor; al levantar
   * stayflow-api se cambia a true y la lista de hoteles viene de MySQL.
   */
  var USAR_API = false;

  var hoteles = [
    {
      id: 1,
      nombre: 'Hotel Plaza Central',
      ciudad: 'Barranquilla',
      distancia: 'A 500 m del centro',
      categoria: 4,
      calificacion: 9.2,
      precioNoche: 150000,
      imagen: 'https://media-cdn.tripadvisor.com/media/photo-s/16/1a/ea/54/hotel-presidente-4s.jpg',
      servicios: ['Wi-Fi', 'Desayuno', 'Piscina']
    },
    {
      id: 2,
      nombre: 'Hotel Vista Urbana',
      ciudad: 'Cartagena',
      distancia: 'A 1 km del centro',
      categoria: 4,
      calificacion: 8.8,
      precioNoche: 180000,
      imagen:
        'https://images.trvl-media.com/lodging/121000000/120640000/120637200/' +
        '120637154/47eafa18.jpg?impolicy=resizecrop&rw=575&rh=575&ra=fill',
      servicios: ['Wi-Fi', 'Parqueadero', 'Restaurante']
    }
  ];

  var habitaciones = [
    { id: 1, hotelId: 1, numero: '101', tipo: 'Doble', capacidad: 2, precio: 150000, estado: 'Disponible' },
    { id: 2, hotelId: 1, numero: '102', tipo: 'Doble', capacidad: 2, precio: 150000, estado: 'Ocupada' },
    { id: 3, hotelId: 1, numero: '201', tipo: 'Suite', capacidad: 4, precio: 280000, estado: 'Disponible' },
    { id: 4, hotelId: 1, numero: '202', tipo: 'Suite', capacidad: 4, precio: 280000, estado: 'Ocupada' },
    { id: 5, hotelId: 2, numero: '301', tipo: 'Sencilla', capacidad: 1, precio: 120000, estado: 'Disponible' },
    { id: 6, hotelId: 2, numero: '302', tipo: 'Doble', capacidad: 2, precio: 180000, estado: 'Disponible' },
    { id: 7, hotelId: 2, numero: '401', tipo: 'Familiar', capacidad: 5, precio: 320000, estado: 'Ocupada' }
  ];

  var reservas = [
    {
      id: 'R-001',
      cliente: 'Juan Pérez',
      documento: '1234567890',
      hotelId: 1,
      habitacion: '101',
      entrada: '2025-12-10',
      salida: '2025-12-15',
      estado: 'Confirmada',
      total: 750000
    },
    {
      id: 'R-002',
      cliente: 'María Gómez',
      documento: '1098765432',
      hotelId: 1,
      habitacion: '201',
      entrada: '2025-12-18',
      salida: '2025-12-20',
      estado: 'Pendiente',
      total: 560000
    },
    {
      id: 'R-003',
      cliente: 'Carlos Ruiz',
      documento: '79456123',
      hotelId: 1,
      habitacion: '102',
      entrada: '2025-12-08',
      salida: '2025-12-12',
      estado: 'En curso',
      total: 600000
    },
    {
      id: 'R-004',
      cliente: 'Laura Sánchez',
      documento: '1087456321',
      hotelId: 2,
      habitacion: '401',
      entrada: '2025-12-22',
      salida: '2025-12-27',
      estado: 'Confirmada',
      total: 1600000
    }
  ];

  var pagos = [
    { id: 'P-001', reserva: 'R-001', cliente: 'Juan Pérez', fecha: '2025-12-09', monto: 750000, metodo: 'Tarjeta' },
    { id: 'P-002', reserva: 'R-002', cliente: 'María Gómez', fecha: '2025-12-07', monto: 560000, metodo: 'PSE' },
    { id: 'P-003', reserva: 'R-003', cliente: 'Carlos Ruiz', fecha: '2025-12-08', monto: 600000, metodo: 'Efectivo' }
  ];

  var servicios = [
    { id: 1, habitacion: '102', servicio: 'Room service', fecha: '2025-12-10', monto: 50000 },
    { id: 2, habitacion: '401', servicio: 'Lavandería', fecha: '2025-12-23', monto: 30000 }
  ];

  var resenas = [
    {
      id: 1,
      hotelId: 1,
      autor: 'María Gómez',
      calificacion: 5,
      fecha: '2025-11-02',
      texto: 'Excelente atención y ubicación. El desayuno es muy completo.'
    },
    {
      id: 2,
      hotelId: 1,
      autor: 'Carlos Ruiz',
      calificacion: 4,
      fecha: '2025-10-21',
      texto: 'Habitaciones amplias y limpias. El ascensor demoró un poco.'
    },
    {
      id: 3,
      hotelId: 2,
      autor: 'Juan Pérez',
      calificacion: 4,
      fecha: '2025-10-05',
      texto: 'Muy buena relación entre precio y calidad. Volvería.'
    }
  ];

  /**
   * Calcula el valor de una reserva: noches por tarifa mas servicios.
   * Es la unica formula de total del front-end; ninguna pantalla la repite.
   * @param {Object} opciones Datos del calculo.
   * @param {number} opciones.precioNoche Tarifa por noche.
   * @param {number} opciones.noches Cantidad de noches.
   * @param {number} [opciones.servicios] Valor de servicios adicionales.
   * @returns {number} Total en pesos.
   */
  function calcularTotal(opciones) {
    var noches = Number(opciones.noches) || 0;
    var tarifa = Number(opciones.precioNoche) || 0;
    var extras = Number(opciones.servicios) || 0;
    return Math.max(0, tarifa * noches + extras);
  }

  /**
   * Busca un hotel por su identificador.
   * @param {number} id Identificador del hotel.
   * @returns {Object|undefined} Hotel encontrado.
   */
  function buscarHotel(id) {
    return hoteles.filter(function (hotel) {
      return hotel.id === Number(id);
    })[0];
  }

  /**
   * Devuelve las habitaciones de un hotel.
   * @param {number} hotelId Identificador del hotel.
   * @returns {Array} Habitaciones del hotel.
   */
  function habitacionesDe(hotelId) {
    return habitaciones.filter(function (habitacion) {
      return habitacion.hotelId === Number(hotelId);
    });
  }

  /**
   * Devuelve las resenas de un hotel, de la mas reciente a la mas antigua.
   * @param {number} hotelId Identificador del hotel.
   * @returns {Array} Resenas ordenadas.
   */
  function resenasDe(hotelId) {
    return resenas
      .filter(function (resena) {
        return resena.hotelId === Number(hotelId);
      })
      .sort(function (a, b) {
        return a.fecha < b.fecha ? 1 : -1;
      });
  }

  /**
   * Agrega una resena al arreglo en memoria.
   * @param {Object} resena Datos de la resena.
   * @returns {Object} Resena creada con su identificador.
   */
  function agregarResena(resena) {
    var nueva = Object.assign({ id: resenas.length + 1 }, resena);
    resenas.push(nueva);
    return nueva;
  }

  /**
   * Elimina una resena por su identificador.
   * @param {number} id Identificador de la resena.
   * @returns {boolean} true si se elimino.
   */
  function eliminarResena(id) {
    var posicion = resenas.findIndex(function (resena) {
      return resena.id === Number(id);
    });
    if (posicion === -1) {
      return false;
    }
    resenas.splice(posicion, 1);
    return true;
  }

  /**
   * Consulta los hoteles en la API y, si falla, devuelve los locales.
   * @returns {Promise<Array>} Lista de hoteles.
   */
  function cargarHoteles() {
    if (!USAR_API) {
      return Promise.resolve(hoteles);
    }

    return fetch(URL_API + '/hoteles', { headers: { Accept: 'application/json' } })
      .then(function (respuesta) {
        if (!respuesta.ok) {
          throw new Error('Respuesta ' + respuesta.status);
        }
        return respuesta.json();
      })
      .then(function (cuerpo) {
        var lista = Array.isArray(cuerpo) ? cuerpo : cuerpo.datos || cuerpo.data || [];
        if (!Array.isArray(lista) || lista.length === 0 || !lista[0].nombre) {
          throw new Error('Formato inesperado');
        }
        return lista;
      })
      .catch(function () {
        return hoteles;
      });
  }

  return {
    URL_API: URL_API,
    hoteles: hoteles,
    habitaciones: habitaciones,
    reservas: reservas,
    pagos: pagos,
    servicios: servicios,
    resenas: resenas,
    calcularTotal: calcularTotal,
    buscarHotel: buscarHotel,
    habitacionesDe: habitacionesDe,
    resenasDe: resenasDe,
    agregarResena: agregarResena,
    eliminarResena: eliminarResena,
    cargarHoteles: cargarHoteles
  };
})();
