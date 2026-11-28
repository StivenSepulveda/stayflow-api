/**
 * STAYFLOW - Recibo de la reserva del cliente.
 * Consulta el recibo en la API y muestra el desglose completo del pago.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var api = SYFT.api;
  var formato = SYFT.formato;

  var parametros = new URLSearchParams(window.location.search);
  var idReserva = Number(parametros.get('reserva'));
  var alerta = componentes.crearAlerta();
  var contenedor = document.getElementById('detalleReserva');

  document.getElementById('alertaReserva').appendChild(alerta);

  if (!idReserva) {
    window.location.replace('user-search.html');
    return;
  }

  /**
   * Crea una linea de dato con etiqueta y valor.
   * @param {string} etiqueta Nombre del dato.
   * @param {string} valor Valor visible.
   * @returns {HTMLElement} Linea.
   */
  function fila(etiqueta, valor) {
    var linea = componentes.crearElemento('div', 'resumen-estancia__fila');
    linea.appendChild(componentes.crearElemento('span', null, etiqueta));
    linea.appendChild(componentes.crearElemento('strong', null, valor));
    return linea;
  }

  /**
   * Pinta el recibo completo.
   * @param {Object} recibo Datos devueltos por la API.
   */
  function pintar(recibo) {
    contenedor.innerHTML = '';

    var cabecera = componentes.crearElemento('div', 'recibo__cabecera');
    var imagen = componentes.crearElemento('img', 'recibo__imagen');
    imagen.src = SYFT.rutas.imagen(recibo.hotel.imagen);
    imagen.alt = 'Fotografía de ' + recibo.hotel.nombre;

    var titulo = componentes.crearElemento('div', 'recibo__titulo');
    titulo.appendChild(
      componentes.crearInsignia(
        recibo.estado,
        recibo.estado === 'Cancelada' ? 'alerta' : 'exito'
      )
    );
    titulo.appendChild(
      componentes.crearElemento('h1', 'titulo-seccion', 'Recibo de la reserva')
    );
    titulo.appendChild(
      componentes.crearElemento(
        'p',
        'texto-suave mb-0',
        'Reserva N° ' + recibo.idReserva + ' · ' + recibo.hotel.nombre +
          ' · ' + recibo.hotel.ciudad
      )
    );

    cabecera.appendChild(imagen);
    cabecera.appendChild(titulo);
    contenedor.appendChild(cabecera);

    var rejilla = componentes.crearElemento('div', 'recibo__rejilla');

    var estancia = componentes.crearElemento('div', 'recibo__bloque');
    estancia.appendChild(componentes.crearElemento('h2', 'tarjeta__titulo', 'Estancia'));
    estancia.appendChild(fila('Huésped', recibo.cliente));
    estancia.appendChild(fila('Correo', recibo.email));
    estancia.appendChild(
      fila('Habitación', recibo.habitacion.numero + ' · ' + recibo.habitacion.tipo)
    );
    estancia.appendChild(fila('Entrada', formato.fechaLarga(recibo.fechaInicio)));
    estancia.appendChild(fila('Salida', formato.fechaLarga(recibo.fechaFin)));
    estancia.appendChild(fila('Duración', recibo.dias + ' días'));
    estancia.appendChild(fila('Huéspedes', String(recibo.numPersonas)));

    var desglose = componentes.crearElemento('div', 'recibo__bloque');
    desglose.appendChild(componentes.crearElemento('h2', 'tarjeta__titulo', 'Detalle'));

    var caja = componentes.crearElemento('div', 'resumen-pago');
    var etiquetaBase = recibo.proporcional
      ? 'Alojamiento (' + recibo.dias + ' de 7 días)'
      : 'Alojamiento (' + recibo.semanas + ' semana' +
        (recibo.semanas === 1 ? '' : 's') +
        (recibo.diasExtra ? ' + ' + recibo.diasExtra + ' días extra' : '') + ')';

    caja.appendChild(
      lineaResumen(etiquetaBase, formato.precio(recibo.base))
    );

    (recibo.servicios || []).forEach(function (servicio) {
      caja.appendChild(
        lineaResumen(
          servicio.nombre + ' × ' + servicio.cantidad,
          formato.precio(servicio.subtotal)
        )
      );
    });

    if (!recibo.servicios || !recibo.servicios.length) {
      caja.appendChild(lineaResumen('Servicios adicionales', formato.precio(0)));
    }

    var total = componentes.crearElemento('div', 'resumen-pago__total');
    total.appendChild(componentes.crearElemento('span', null, 'Total pagado'));
    total.appendChild(componentes.crearElemento('span', null, formato.precio(recibo.total)));
    caja.appendChild(total);

    desglose.appendChild(caja);
    rejilla.appendChild(estancia);
    rejilla.appendChild(desglose);
    contenedor.appendChild(rejilla);

    if (recibo.pago) {
      var pago = componentes.crearElemento('div', 'recibo__pago');
      var tituloPago = componentes.crearElemento('h2', 'tarjeta__titulo', 'Pago');
      pago.appendChild(tituloPago);
      pago.appendChild(fila('Método', recibo.pago.metodo));
      pago.appendChild(fila('Estado', recibo.pago.estado));
      pago.appendChild(fila('Referencia', recibo.pago.referencia));
      pago.appendChild(fila('Fecha', formato.fechaHora(recibo.pago.fecha_pago)));

      if (recibo.factura) {
        pago.appendChild(
          fila('Factura', 'N° ' + recibo.factura.id_factura)
        );
        pago.appendChild(fila('Subtotal', formato.precio(recibo.factura.subtotal)));
        pago.appendChild(fila('IVA 19 %', formato.precio(recibo.factura.iva)));
      }

      contenedor.appendChild(pago);
    }

    var acciones = componentes.crearElemento('div', 'grupo-acciones mt-4');
    var volver = componentes.crearElemento('a', 'btn btn-marca', 'Volver al buscador');
    volver.href = 'user-search.html';
    acciones.appendChild(volver);

    var imprimir = componentes.crearElemento('button', 'btn btn-outline-secondary', 'Imprimir recibo');
    imprimir.type = 'button';
    imprimir.addEventListener('click', function () {
      window.print();
    });
    acciones.appendChild(imprimir);

    if (recibo.estado !== 'Cancelada' && recibo.estado !== 'Finalizada') {
      var cancelar = componentes.crearElemento('button', 'btn btn-acento', 'Cancelar reserva');
      cancelar.type = 'button';
      cancelar.addEventListener('click', function () {
        if (!window.confirm('¿Confirma la cancelación de la reserva ' + recibo.idReserva + '?')) {
          return;
        }
        cancelar.disabled = true;
        cancelar.textContent = 'Cancelando…';
        api
          .cambiarEstado(recibo.idReserva, 'Cancelada')
          .then(function (actualizado) {
            pintar(actualizado);
            componentes.mostrarAlerta(
              alerta,
              'La reserva ' + recibo.idReserva + ' quedó cancelada.',
              'exito'
            );
          })
          .catch(function (error) {
            componentes.mostrarAlerta(alerta, error.message, 'error');
            cancelar.disabled = false;
            cancelar.textContent = 'Cancelar reserva';
          });
      });
      acciones.appendChild(cancelar);
    }

    contenedor.appendChild(acciones);
  }

  /**
   * Linea del desglose.
   * @param {string} etiqueta Texto de la izquierda.
   * @param {string} valor Texto de la derecha.
   * @returns {HTMLElement} Linea.
   */
  function lineaResumen(etiqueta, valor) {
    var linea = componentes.crearElemento('div', 'resumen-pago__fila');
    linea.appendChild(componentes.crearElemento('span', null, etiqueta));
    linea.appendChild(componentes.crearElemento('strong', null, valor));
    return linea;
  }

  api
    .recibo(idReserva)
    .then(pintar)
    .catch(function (error) {
      componentes.mostrarAlerta(alerta, error.message, 'error');
      contenedor.appendChild(
        componentes.crearEstadoVacio(
          'No se encontró la reserva',
          'Verifique el número de reserva o regrese al buscador.'
        )
      );
    });
})();
