/**
 * STAYFLOW - Detalle del hotel.
 * Monta la ficha del hotel, la tabla de habitaciones y el modulo de resenas.
 * El boton de eliminar resena solo aparece para el autor o el administrador.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
  var datos = SYFT.datos;
  var formato = SYFT.formato;

  var parametros = new URLSearchParams(window.location.search);
  var idHotel = Number(parametros.get('hotel')) || 1;
  var hotel = datos.buscarHotel(idHotel) || datos.hoteles[0];

  var alertaResena = componentes.crearAlerta();
  var contenedorResenas = document.getElementById('contenedorResenas');
  var formulario = document.getElementById('formularioResena');

  document.getElementById('alertaResena').appendChild(alertaResena);

  /**
   * Pinta la informacion general del hotel.
   * @returns {void}
   */
  function pintarHotel() {
    document.getElementById('imagenHotel').src = hotel.imagen;
    document.getElementById('imagenHotel').alt = 'Fotografía de ' + hotel.nombre;
    document.getElementById('nombreHotel').textContent = hotel.nombre;
    document.getElementById('ubicacionHotel').textContent =
      hotel.distancia + ' · ' + hotel.ciudad + ' · Categoría ' + hotel.categoria + ' estrellas';
    document.getElementById('descripcionHotel').textContent =
      'Hotel con habitaciones confortables, recepción permanente y servicios adicionales ' +
      'para viajes de negocios y turismo. Calificación de huéspedes: ' +
      hotel.calificacion.toFixed(1) + ' / 10.';
    document.getElementById('tarifaHotel').textContent = formato.precio(hotel.precioNoche);
    document.getElementById('detalleTarifa').textContent =
      'Incluye impuestos. Tarifa mínima de las habitaciones disponibles.';
    document.getElementById('botonReservar').href =
      'cliente-pago.html?hotel=' + hotel.id + '&reserva=R-001';

    var servicios = document.getElementById('serviciosHotel');
    servicios.innerHTML = '';
    hotel.servicios.forEach(function (servicio) {
      servicios.appendChild(componentes.crearInsignia(servicio, 'neutra'));
    });
  }

  /**
   * Pinta la tabla de habitaciones del hotel.
   * @returns {void}
   */
  function pintarHabitaciones() {
    var filas = datos.habitacionesDe(hotel.id).map(function (habitacion) {
      var estado = componentes.crearInsignia(
        habitacion.estado,
        habitacion.estado === 'Disponible' ? 'exito' : 'alerta'
      );
      return [habitacion.numero, habitacion.tipo, habitacion.capacidad, formato.precio(habitacion.precio), estado];
    });

    componentes.montar(
      '#tablaHabitaciones',
      componentes.crearTabla({
        columnas: ['Número', 'Tipo', 'Capacidad', 'Precio por noche', 'Estado'],
        filas: filas,
        mensajeVacio: 'Este hotel todavía no tiene habitaciones registradas.'
      })
    );
  }

  /**
   * Pinta las resenas aplicando el permiso de eliminacion.
   * @returns {void}
   */
  function pintarResenas() {
    var resenas = datos.resenasDe(hotel.id);
    contenedorResenas.innerHTML = '';

    var promedio = resenas.length
      ? resenas.reduce(function (suma, resena) {
          return suma + resena.calificacion;
        }, 0) / resenas.length
      : 0;

    document.getElementById('resumenResenas').textContent = resenas.length
      ? resenas.length + ' reseñas · promedio ' + promedio.toFixed(1) + ' de 5'
      : 'Todavía no hay reseñas de este hotel.';

    if (!resenas.length) {
      contenedorResenas.appendChild(
        componentes.crearEstadoVacio('Sin reseñas', 'Sea el primero en comentar su estadía.')
      );
      return;
    }

    resenas.forEach(function (resena) {
      contenedorResenas.appendChild(
        componentes.crearResena(resena, {
          puedeEliminar: SYFT.sesion.puedeModificar(resena.autor),
          onEliminar: function (seleccionada) {
            if (window.confirm('¿Desea eliminar la reseña de ' + seleccionada.autor + '?')) {
              datos.eliminarResena(seleccionada.id);
              pintarResenas();
              componentes.mostrarAlerta(alertaResena, 'La reseña se eliminó correctamente.', 'exito');
            }
          }
        })
      );
    });
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    var texto = document.getElementById('textoResena');
    validacion.limpiarFormulario(formulario);

    if (texto.value.trim().length < 10) {
      validacion.marcarError(texto, 'Escriba un comentario de al menos 10 caracteres.');
      componentes.mostrarAlerta(alertaResena, 'El comentario es demasiado corto.', 'error');
      return;
    }

    datos.agregarResena({
      hotelId: hotel.id,
      autor: SYFT.sesion.obtener().nombre,
      calificacion: Number(document.getElementById('calificacionResena').value),
      fecha: new Date().toISOString().slice(0, 10),
      texto: texto.value.trim()
    });

    texto.value = '';
    pintarResenas();
    componentes.mostrarAlerta(alertaResena, 'Su reseña se publicó correctamente.', 'exito');
  });

  pintarHotel();
  pintarHabitaciones();
  pintarResenas();
})();
