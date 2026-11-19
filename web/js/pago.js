/**
 * STAYFLOW - Pago de la reserva.
 * Toma la reserva indicada en la URL, calcula el total con la formula unica
 * de SYFT.datos.calcularTotal y valida los datos de la tarjeta.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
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
  var servicios = datos.servicios
    .filter(function (servicio) {
      return servicio.habitacion === reserva.habitacion;
    })
    .reduce(function (suma, servicio) {
      return suma + servicio.monto;
    }, 0);

  var total = datos.calcularTotal({
    precioNoche: hotel.precioNoche,
    noches: noches,
    servicios: servicios
  });

  var formulario = document.getElementById('formularioPago');
  var alerta = componentes.crearAlerta();

  document.getElementById('alertaPago').appendChild(alerta);

  /**
   * Llena los selectores de mes y año de la tarjeta.
   * @returns {void}
   */
  function prepararFechas() {
    var mes = document.getElementById('mesTarjeta');
    var anio = document.getElementById('anioTarjeta');
    var nombresMes = [
      '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'
    ];
    var anioActual = new Date().getFullYear();

    nombresMes.forEach(function (numero) {
      var opcion = document.createElement('option');
      opcion.value = numero;
      opcion.textContent = numero;
      mes.appendChild(opcion);
    });

    for (var i = 0; i < 6; i += 1) {
      var opcionAnio = document.createElement('option');
      opcionAnio.value = String(anioActual + i);
      opcionAnio.textContent = String(anioActual + i);
      anio.appendChild(opcionAnio);
    }
  }

  /**
   * Pinta el resumen con el desglose y el total de la reserva.
   * @returns {void}
   */
  function pintarResumen() {
    var resumen = componentes.crearResumenPago({
      filas: [
        {
          etiqueta:
            'Habitación ' + reserva.habitacion + ' · ' + noches + ' noches × ' +
            formato.precio(hotel.precioNoche),
          valor: hotel.precioNoche * noches
        },
        { etiqueta: 'Servicios adicionales', valor: servicios },
        { etiqueta: 'Impuestos', valor: 0 }
      ],
      total: total
    });

    componentes.montar('#resumenPago', resumen);
  }

  /**
   * Valida los campos del formulario de pago.
   * @returns {boolean} true si el formulario es valido.
   */
  function validar() {
    var titular = document.getElementById('nombreTitular');
    var tarjeta = document.getElementById('numeroTarjeta');
    var codigo = document.getElementById('codigoTarjeta');
    var correcto = true;

    validacion.limpiarFormulario(formulario);

    if (!validacion.requerido(titular.value)) {
      validacion.marcarError(titular, 'Escriba el nombre del titular.');
      correcto = false;
    }

    if (!validacion.tarjeta(tarjeta.value)) {
      validacion.marcarError(tarjeta, 'El número debe tener entre 13 y 19 dígitos.');
      correcto = false;
    }

    if (!/^\d{3,4}$/.test(codigo.value)) {
      validacion.marcarError(codigo, 'Código de 3 o 4 dígitos.');
      correcto = false;
    }

    return correcto;
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    if (!validar()) {
      componentes.mostrarAlerta(alerta, 'Revise los datos de la tarjeta.', 'error');
      return;
    }

    reserva.total = total;
    componentes.mostrarAlerta(
      alerta,
      'Pago aprobado por ' + formato.precio(total) + '. Redirigiendo a su reserva…',
      'exito'
    );

    window.setTimeout(function () {
      SYFT.pagina.ir('cliente-reserva.html?reserva=' + reserva.id);
    }, 700);
  });

  prepararFechas();
  pintarResumen();
})();
