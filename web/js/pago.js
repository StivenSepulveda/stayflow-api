/**
 * STAYFLOW - Pago de la reserva.
 * Recibe la cotizacion guardada en el detalle, muestra el mismo total,
 * valida la tarjeta y crea la reserva en la API.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
  var api = SYFT.api;
  var formato = SYFT.formato;

  var sesion = SYFT.sesion.obtener();
  var guardada = SYFT.cotizacion.leer();

  if (!sesion || !guardada || !guardada.cotizacion) {
    window.location.replace('user-search.html');
    return;
  }

  var cotizacion = guardada.cotizacion;
  var hotel = guardada.hotel;
  var habitacion = cotizacion.habitacion;

  var formulario = document.getElementById('formularioPago');
  var alerta = componentes.crearAlerta();
  var boton = document.getElementById('botonPagar');
  var metodo = document.getElementById('metodoPago');

  document.getElementById('alertaPago').appendChild(alerta);

  /**
   * Llena los selectores de mes y año de la tarjeta.
   */
  function prepararFechas() {
    var mes = document.getElementById('mesTarjeta');
    var anio = document.getElementById('anioTarjeta');
    var anioActual = new Date().getFullYear();

    for (var m = 1; m <= 12; m += 1) {
      var opcionMes = document.createElement('option');
      opcionMes.value = String(m).padStart(2, '0');
      opcionMes.textContent = String(m).padStart(2, '0');
      mes.appendChild(opcionMes);
    }

    for (var i = 0; i < 6; i += 1) {
      var opcionAnio = document.createElement('option');
      opcionAnio.value = String(anioActual + i);
      opcionAnio.textContent = String(anioActual + i);
      anio.appendChild(opcionAnio);
    }
  }

  /**
   * Pinta la ficha de la estancia y el desglose del pago.
   */
  function pintarResumen() {
    document.getElementById('nombreHotelPago').textContent = hotel.nombre;
    document.getElementById('detalleEstancia').textContent =
      'Habitación ' + habitacion.numero + ' · ' + habitacion.tipo +
      ' · ' + cotizacion.numPersonas + ' personas';
    document.getElementById('fechasPago').textContent =
      formato.fechaLarga(cotizacion.fechaInicio) + ' al ' +
      formato.fechaLarga(cotizacion.fechaFin) + ' · ' + cotizacion.dias + ' días';

    var filas = [];
    var etiquetaBase = cotizacion.proporcional
      ? 'Alojamiento (' + cotizacion.dias + ' de 7 días)'
      : 'Alojamiento (' + cotizacion.semanas + ' semana' +
        (cotizacion.semanas === 1 ? '' : 's') +
        (cotizacion.diasExtra ? ' + ' + cotizacion.diasExtra + ' días extra' : '') + ')';

    filas.push({ etiqueta: etiquetaBase, valor: cotizacion.base });
    (cotizacion.servicios || []).forEach(function (servicio) {
      filas.push({ etiqueta: servicio.nombre, valor: servicio.precio });
    });
    if (!cotizacion.servicios || !cotizacion.servicios.length) {
      filas.push({ etiqueta: 'Servicios adicionales', valor: 0 });
    }

    componentes.montar(
      '#resumenPago',
      componentes.crearResumenPago({ filas: filas, total: cotizacion.total })
    );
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

    boton.disabled = true;
    boton.textContent = 'Procesando pago…';
    alerta.hidden = true;

    api
      .crearReserva({
        idUsuario: sesion.idUsuario,
        idHabitacion: habitacion.id_habitacion,
        fechaInicio: cotizacion.fechaInicio,
        fechaFin: cotizacion.fechaFin,
        numPersonas: cotizacion.numPersonas,
        servicios: (cotizacion.servicios || []).map(function (servicio) {
          return servicio.id;
        }),
        idMetodoPago: Number(metodo.value) || 1
      })
      .then(function (recibo) {
        SYFT.cotizacion.limpiar();
        componentes.mostrarAlerta(
          alerta,
          'Pago aprobado por ' + formato.precio(recibo.total) + '. Redirigiendo a su reserva…',
          'exito'
        );
        window.setTimeout(function () {
          window.location.href = 'cliente-reserva.html?reserva=' + recibo.idReserva;
        }, 700);
      })
      .catch(function (error) {
        componentes.mostrarAlerta(alerta, error.message, 'error');
        boton.disabled = false;
        boton.textContent = 'Confirmar pago';
      });
  });

  document.getElementById('nombreTitular').value = sesion.nombre;
  prepararFechas();
  pintarResumen();
})();
