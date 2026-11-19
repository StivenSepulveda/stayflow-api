/**
 * STAYFLOW - Buscador de hoteles.
 * Monta las tarjetas de hotel y aplica los filtros del formulario.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
  var datos = SYFT.datos;

  var formulario = document.getElementById('formularioBusqueda');
  var listado = document.getElementById('listaHoteles');
  var conteo = document.getElementById('conteoResultados');
  var alerta = componentes.crearAlerta();
  var hoteles = [];

  document.getElementById('alertaBusqueda').appendChild(alerta);

  /**
   * Dibuja las tarjetas de los hoteles recibidos.
   * @param {Array} lista Hoteles filtrados.
   * @returns {void}
   */
  function pintar(lista) {
    listado.innerHTML = '';

    if (!lista.length) {
      listado.appendChild(
        componentes.crearEstadoVacio(
          'Sin resultados',
          'No hay hoteles que coincidan con el destino y las fechas indicadas.'
        )
      );
      conteo.textContent = '0 hoteles encontrados';
      return;
    }

    lista.forEach(function (hotel) {
      listado.appendChild(
        componentes.crearTarjetaHotel(hotel, { enlaceDetalle: 'hotel-detail.html' })
      );
    });

    conteo.textContent = lista.length + (lista.length === 1 ? ' hotel encontrado' : ' hoteles encontrados');
  }

  /**
   * Filtra los hoteles por destino y capacidad de las habitaciones.
   * @returns {void}
   */
  function filtrar() {
    var destino = document.getElementById('destino').value.trim().toLowerCase();
    var personas = Number(document.getElementById('personas').value) || 1;

    var resultado = hoteles.filter(function (hotel) {
      var coincideDestino =
        !destino ||
        hotel.nombre.toLowerCase().indexOf(destino) > -1 ||
        hotel.ciudad.toLowerCase().indexOf(destino) > -1;

      var tieneCapacidad = datos.habitacionesDe(hotel.id).some(function (habitacion) {
        return habitacion.capacidad >= personas && habitacion.estado === 'Disponible';
      });

      return coincideDestino && tieneCapacidad;
    });

    pintar(resultado);
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    var entrada = document.getElementById('fechaEntrada');
    var salida = document.getElementById('fechaSalida');

    validacion.limpiarFormulario(formulario);

    if (!validacion.rangoFechas(entrada.value, salida.value)) {
      validacion.marcarError(salida, 'La fecha de regreso debe ser posterior a la de inicio.');
      componentes.mostrarAlerta(alerta, 'Revise el rango de fechas de la búsqueda.', 'error');
      return;
    }

    alerta.hidden = true;
    filtrar();
  });

  datos.cargarHoteles().then(function (lista) {
    hoteles = lista;
    pintar(hoteles);
  });
})();
