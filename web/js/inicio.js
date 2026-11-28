/**
 * STAYFLOW - Portada.
 * Carga los hoteles publicados y los muestra como tarjetas destacadas.
 */
(function () {
  'use strict';

  var api = SYFT.api;
  var componentes = SYFT.componentes;

  var contenedor = document.getElementById('hotelesDestacados');
  var alerta = componentes.crearAlerta();

  document.getElementById('alertaInicio').appendChild(alerta);

  var SERVICIOS = {
    1: ['Wi-Fi', 'Desayuno', 'Piscina'],
    2: ['Wi-Fi', 'Parqueadero', 'Restaurante'],
    3: ['Wi-Fi', 'Spa', 'Playa']
  };

  /**
   * Abre el buscador para elegir hotel y fechas.
   */
  function irAlBuscador() {
    window.location.href = 'user/user-search.html';
  }

  api
    .hoteles()
    .then(function (hoteles) {
      contenedor.innerHTML = '';

      hoteles.slice(0, 3).forEach(function (hotel) {
        hotel.servicios = SERVICIOS[hotel.id_hotel] || ['Wi-Fi', 'Recepción 24 h'];
        contenedor.appendChild(
          componentes.crearTarjetaHotel(hotel, { onSeleccionar: irAlBuscador })
        );
      });
    })
    .catch(function (error) {
      contenedor.innerHTML = '';
      componentes.mostrarAlerta(alerta, error.message, 'error');
      contenedor.appendChild(
        componentes.crearEstadoVacio(
          'No se pudieron cargar los hoteles',
          'Verifique que la API esté encendida en http://127.0.0.1:3000.'
        )
      );
    });
})();
