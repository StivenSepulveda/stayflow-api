/**
 * STAYFLOW - Resumen de la reserva del cliente.
 * Muestra el detalle y permite solicitar un cambio o cancelar la reserva.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var datos = SYFT.datos;
  var formato = SYFT.formato;

  var parametros = new URLSearchParams(window.location.search);
  var idReserva = parametros.get('reserva') || 'R-001';
  var reserva =
    datos.reservas.filter(function (item) {
      return item.id === idReserva;
    })[0] || datos.reservas[0];

  var hotel = datos.buscarHotel(reserva.hotelId);
  var noches = formato.noches(reserva.entrada, reserva.salida);

  var alerta = componentes.crearAlerta();
  var botonModificar = document.getElementById('botonModificar');
  var botonCancelar = document.getElementById('botonCancelar');

  document.getElementById('alertaReserva').appendChild(alerta);

  /**
   * Pinta la tarjeta con el detalle de la reserva.
   * @returns {void}
   */
  function pintar() {
    var contenedor = document.getElementById('detalleReserva');
    contenedor.innerHTML = '';

    var cuerpo = componentes.crearElemento('div', 'tarjeta__cuerpo');
    var titulo = componentes.crearElemento('h2', 'tarjeta__titulo', 'Reserva ' + reserva.id);
    cuerpo.appendChild(titulo);

    var estado = componentes.crearInsignia(
      reserva.estado,
      reserva.estado === 'Cancelada' ? 'alerta' : 'exito'
    );
    cuerpo.appendChild(estado);

    var datosReserva = [
      ['Hotel', hotel.nombre + ' · ' + hotel.ciudad],
      ['Habitación', reserva.habitacion + ' · Tarifa ' + formato.precio(hotel.precioNoche)],
      ['Fechas', formato.fechaCorta(reserva.entrada) + ' al ' + formato.fechaCorta(reserva.salida)],
      ['Noches', String(noches)],
      ['Huésped', reserva.cliente],
      ['Total pagado', formato.precio(reserva.total)]
    ];

    datosReserva.forEach(function (fila) {
      var parrafo = componentes.crearElemento('p', 'mb-2');
      parrafo.appendChild(componentes.crearElemento('strong', null, fila[0] + ': '));
      parrafo.appendChild(document.createTextNode(fila[1]));
      cuerpo.appendChild(parrafo);
    });

    contenedor.appendChild(cuerpo);
  }

  botonModificar.addEventListener('click', function () {
    if (reserva.estado === 'Cancelada') {
      componentes.mostrarAlerta(alerta, 'La reserva está cancelada y no se puede modificar.', 'error');
      return;
    }
    componentes.mostrarAlerta(
      alerta,
      'Solicitud de cambio registrada. El hotel confirmará la nueva fecha por correo.',
      'exito'
    );
  });

  botonCancelar.addEventListener('click', function () {
    if (reserva.estado === 'Cancelada') {
      componentes.mostrarAlerta(alerta, 'La reserva ya estaba cancelada.', 'error');
      return;
    }

    if (!window.confirm('¿Confirma la cancelación de la reserva ' + reserva.id + '?')) {
      return;
    }

    reserva.estado = 'Cancelada';
    pintar();
    componentes.mostrarAlerta(
      alerta,
      'La reserva ' + reserva.id + ' quedó cancelada. La habitación vuelve a estar disponible.',
      'exito'
    );
  });

  pintar();
})();
