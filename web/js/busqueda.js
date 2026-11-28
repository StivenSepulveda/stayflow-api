/**
 * STAYFLOW - Buscador de hoteles.
 * Consulta los hoteles en la API, aplica los filtros del formulario y
 * exige una sesion antes de abrir el detalle de un hotel.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
  var api = SYFT.api;
  var formato = SYFT.formato;

  var SERVICIOS = {
    1: ['Wi-Fi', 'Desayuno', 'Piscina'],
    2: ['Wi-Fi', 'Parqueadero', 'Restaurante'],
    3: ['Wi-Fi', 'Spa', 'Playa']
  };

  var formulario = document.getElementById('formularioBusqueda');
  var listado = document.getElementById('listaHoteles');
  var conteo = document.getElementById('conteoResultados');
  var alerta = componentes.crearAlerta();
  var hoteles = [];

  document.getElementById('alertaBusqueda').appendChild(alerta);

  /**
   * Completa la informacion que la API no devuelve (servicios del hotel).
   * @param {Object} hotel Hotel de la API.
   * @returns {Object} Hotel con servicios.
   */
  function preparar(hotel) {
    hotel.servicios = SERVICIOS[hotel.id_hotel] || ['Wi-Fi', 'Recepción 24 h'];
    return hotel;
  }

  /**
   * Dibuja las tarjetas de los hoteles recibidos.
   * @param {Array} lista Hoteles filtrados.
   */
  function pintar(lista) {
    listado.innerHTML = '';

    if (!lista.length) {
      listado.appendChild(
        componentes.crearEstadoVacio(
          'Sin resultados',
          'No hay hoteles que coincidan con el destino y el número de personas.'
        )
      );
      conteo.textContent = '0 hoteles encontrados';
      return;
    }

    lista.forEach(function (hotel) {
      listado.appendChild(
        componentes.crearTarjetaHotel(hotel, { onSeleccionar: elegir })
      );
    });

    conteo.textContent =
      lista.length + (lista.length === 1 ? ' hotel encontrado' : ' hoteles encontrados');
  }

  /**
   * Devuelve las fechas y personas elegidas en el formulario.
   * @returns {Object} Parametros de la busqueda.
   */
  function criterios() {
    return {
      entrada: document.getElementById('fechaEntrada').value,
      salida: document.getElementById('fechaSalida').value,
      personas: Number(document.getElementById('personas').value) || 1
    };
  }

  /**
   * Abre el detalle del hotel o pide el acceso si no hay sesion.
   * @param {Object} hotel Hotel seleccionado.
   */
  function elegir(hotel) {
    var sesion = SYFT.sesion.obtener();
    var datos = criterios();

    if (!sesion) {
      SYFT.auth.abrir({
        modo: 'entrar',
        onExito: function () {
          window.location.reload();
        }
      });
      return;
    }

    window.location.href =
      'hotel-detail.html?hotel=' + hotel.id_hotel +
      '&entrada=' + datos.entrada +
      '&salida=' + datos.salida +
      '&personas=' + datos.personas;
  }

  /**
   * Filtra los hoteles por destino y capacidad disponible.
   */
  function filtrar() {
    var destino = document.getElementById('destino').value.trim().toLowerCase();
    var personas = Number(document.getElementById('personas').value) || 1;

    var resultado = hoteles.filter(function (hotel) {
      var coincideDestino =
        !destino ||
        hotel.nombre.toLowerCase().indexOf(destino) > -1 ||
        hotel.ciudad.toLowerCase().indexOf(destino) > -1;

      var tieneCapacidad = (hotel.habitaciones || []).some(function (habitacion) {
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

  /**
   * Carga los hoteles desde la API por primera vez.
   */
  function cargar() {
    api
      .hotelesCompletos()
      .then(function (lista) {
        hoteles = lista.map(preparar);
        pintar(hoteles);
      })
      .catch(function (error) {
        conteo.textContent = 'Sin conexión';
        componentes.mostrarAlerta(alerta, error.message, 'error');
        listado.appendChild(
          componentes.crearEstadoVacio(
            'No se pudieron cargar los hoteles',
            'Verifique que la API esté encendida en http://127.0.0.1:3000.'
          )
        );
      });
  }

  // Fechas sugeridas: una semana a partir de mañana.
  var hoy = new Date();
  var entradaSugerida = new Date(hoy.getTime() + 86400000);
  var salidaSugerida = new Date(hoy.getTime() + 8 * 86400000);
  document.getElementById('fechaEntrada').value = entradaSugerida.toISOString().slice(0, 10);
  document.getElementById('fechaSalida').value = salidaSugerida.toISOString().slice(0, 10);

  cargar();

  if (new URLSearchParams(window.location.search).get('auth') === '1') {
    SYFT.auth.abrir({
      modo: 'entrar',
      onExito: function () {
        window.location.reload();
      }
    });
  }
})();
