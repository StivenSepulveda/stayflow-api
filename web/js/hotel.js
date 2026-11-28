/**
 * STAYFLOW - Detalle del hotel.
 * Consulta el hotel y sus tarifas en la API, permite elegir una
 * habitacion, agregar servicios y calcula el total antes de reservar.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var validacion = SYFT.validacion;
  var api = SYFT.api;
  var formato = SYFT.formato;
  var precio = SYFT.precio;

  var parametros = new URLSearchParams(window.location.search);
  var idHotel = Number(parametros.get('hotel')) || 1;
  var personas = Number(parametros.get('personas')) || 2;

  var hotel = null;
  var habitaciones = [];
  var servicios = [];
  var seleccionada = null;
  var alerta = componentes.crearAlerta();
  var alertaResena = componentes.crearAlerta();

  var listaHabitaciones = document.getElementById('listaHabitaciones');
  var listaServicios = document.getElementById('listaServicios');
  var panelResumen = document.getElementById('panelResumen');

  document.getElementById('alertaHotel').appendChild(alerta);
  document.getElementById('alertaResena').appendChild(alertaResena);

  /**
   * Normaliza las fechas recibidas por la URL y garantiza un rango valido.
   * @returns {{entrada:string, salida:string}} Fechas listas para usar.
   */
  function fechas() {
    var hoy = new Date();
    var entrada = parametros.get('entrada');
    var salida = parametros.get('salida');

    if (!validacion.rangoFechas(entrada, salida)) {
      entrada = new Date(hoy.getTime() + 86400000).toISOString().slice(0, 10);
      salida = new Date(hoy.getTime() + 8 * 86400000).toISOString().slice(0, 10);
    }

    return { entrada: entrada, salida: salida };
  }

  var rango = fechas();
  var dias = precio.diasEntre(rango.entrada, rango.salida);

  /**
   * Pinta la informacion general del hotel.
   */
  function pintarHotel() {
    document.getElementById('imagenHotel').src = SYFT.rutas.imagen(hotel.imagen);
    document.getElementById('imagenHotel').alt = 'Fotografía de ' + hotel.nombre;
    document.getElementById('nombreHotel').textContent = hotel.nombre;
    document.getElementById('ubicacionHotel').textContent =
      hotel.ciudad + ' · ' + (hotel.direccion || '') +
      ' · Categoría ' + (hotel.categoria || '—') + ' estrellas';
    document.getElementById('descripcionHotel').textContent = hotel.descripcion || '';

    var contenedor = document.getElementById('serviciosHotel');
    contenedor.innerHTML = '';
    var calificacion = Number(hotel.calificacion) || 0;
    contenedor.appendChild(
      componentes.crearInsignia(
        calificacion > 0 ? '★ ' + calificacion.toFixed(1) + ' / 5' : 'Sin reseñas',
        'estrella'
      )
    );
    contenedor.appendChild(componentes.crearInsignia('Recepción 24 h', 'neutra'));
  }

  /**
   * Pinta las habitaciones como tarjetas seleccionables.
   */
  function pintarHabitaciones() {
    listaHabitaciones.innerHTML = '';
    habitaciones = hotel.habitaciones || [];

    habitaciones.forEach(function (habitacion) {
      var disponible =
        habitacion.estado === 'Disponible' && habitacion.capacidad >= personas;

      var opcion = document.createElement('label');
      opcion.className =
        'habitacion-opcion' + (disponible ? '' : ' habitacion-opcion--bloqueada');
      opcion.setAttribute('data-id', String(habitacion.id_habitacion));

      var radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'habitacion';
      radio.value = String(habitacion.id_habitacion);
      radio.disabled = !disponible;
      radio.addEventListener('change', function () {
        seleccionada = habitacion;
        marcarSeleccion();
        pintarResumen();
      });

      var cabecera = document.createElement('div');
      cabecera.className = 'habitacion-opcion__cabecera';
      cabecera.appendChild(
        componentes.crearElemento('strong', null, 'Habitación ' + habitacion.numero)
      );
      cabecera.appendChild(
        componentes.crearInsignia(
          habitacion.estado,
          habitacion.estado === 'Disponible' ? 'exito' : 'alerta'
        )
      );

      var tipo = componentes.crearElemento(
        'p',
        'habitacion-opcion__tipo',
        habitacion.tipo + ' · ' + habitacion.capacidad + ' personas'
      );

      var tarifa = componentes.crearElemento('p', 'habitacion-opcion__precio');
      tarifa.appendChild(document.createTextNode(formato.precio(habitacion.precio_semana)));
      tarifa.appendChild(componentes.crearElemento('span', null, ' por semana'));

      var extra = componentes.crearElemento(
        'p',
        'habitacion-opcion__extra',
        '+ ' + formato.precio(habitacion.precio_dia_extra) + ' por día extra'
      );

      opcion.appendChild(radio);
      opcion.appendChild(cabecera);
      opcion.appendChild(tipo);
      opcion.appendChild(tarifa);
      opcion.appendChild(extra);

      if (habitacion.descripcion) {
        opcion.appendChild(
          componentes.crearElemento('p', 'habitacion-opcion__desc', habitacion.descripcion)
        );
      }

      if (!disponible) {
        opcion.appendChild(
          componentes.crearElemento(
            'p',
            'habitacion-opcion__aviso',
            habitacion.estado !== 'Disponible'
              ? 'No disponible para reservar.'
              : 'Capacidad menor a ' + personas + ' personas.'
          )
        );
      }

      listaHabitaciones.appendChild(opcion);
    });

    var primera = habitaciones.filter(function (habitacion) {
      return habitacion.estado === 'Disponible' && habitacion.capacidad >= personas;
    })[0];

    if (primera) {
      seleccionada = primera;
      var control = listaHabitaciones.querySelector(
        'input[value="' + primera.id_habitacion + '"]'
      );
      if (control) {
        control.checked = true;
      }
      marcarSeleccion();
    } else {
      seleccionada = null;
    }
  }

  /** Marca visualmente la habitacion seleccionada. */
  function marcarSeleccion() {
    Array.prototype.forEach.call(
      listaHabitaciones.querySelectorAll('.habitacion-opcion'),
      function (opcion) {
        opcion.classList.toggle(
          'habitacion-opcion--activa',
          Boolean(seleccionada) &&
            opcion.getAttribute('data-id') === String(seleccionada.id_habitacion)
        );
      }
    );
  }

  /**
   * Pinta las casillas de servicios adicionales.
   */
  function pintarServicios() {
    listaServicios.innerHTML = '';

    servicios.forEach(function (servicio) {
      var etiqueta = document.createElement('label');
      etiqueta.className = 'servicio-opcion';

      var casilla = document.createElement('input');
      casilla.type = 'checkbox';
      casilla.value = String(servicio.id_servicio);
      casilla.addEventListener('change', pintarResumen);

      var texto = componentes.crearElemento('span', null, servicio.nombre);
      var valor = componentes.crearElemento(
        'strong',
        null,
        formato.precio(servicio.precio)
      );

      etiqueta.appendChild(casilla);
      etiqueta.appendChild(texto);
      etiqueta.appendChild(valor);
      listaServicios.appendChild(etiqueta);
    });
  }

  /**
   * Devuelve los servicios marcados por el usuario.
   * @returns {Array<Object>} Servicios seleccionados.
   */
  function serviciosMarcados() {
    var marcados = [];
    Array.prototype.forEach.call(
      listaServicios.querySelectorAll('input:checked'),
      function (casilla) {
        var id = Number(casilla.value);
        var servicio = servicios.filter(function (item) {
          return Number(item.id_servicio) === id;
        })[0];
        if (servicio) {
          marcados.push(servicio);
        }
      }
    );
    return marcados;
  }

  /**
   * Calcula el desglose actual de la estancia.
   * @returns {Object} Desglose y servicios.
   */
  function calcular() {
    var marcados = serviciosMarcados();
    var totalServicios = marcados.reduce(function (suma, servicio) {
      return suma + Number(servicio.precio);
    }, 0);

    var desglose = precio.desglose({
      dias: dias,
      precioSemana: seleccionada ? seleccionada.precio_semana : 0,
      precioDiaExtra: seleccionada ? seleccionada.precio_dia_extra : 0,
      servicios: totalServicios
    });

    desglose.servicios = marcados;
    return desglose;
  }

  /**
   * Pinta el panel lateral con el resumen y el total.
   */
  function pintarResumen() {
    var desglose = calcular();
    panelResumen.innerHTML = '';

    var tarjeta = componentes.crearElemento('div', 'tarjeta resumen-estancia');
    var cuerpo = componentes.crearElemento('div', 'tarjeta__cuerpo');

    cuerpo.appendChild(
      componentes.crearElemento('h2', 'tarjeta__titulo', 'Resumen de la estancia')
    );
    cuerpo.appendChild(
      componentes.crearElemento('p', 'resumen-estancia__hotel', hotel.nombre)
    );

    var filas = [
      ['Entrada', formato.fechaLarga(rango.entrada)],
      ['Salida', formato.fechaLarga(rango.salida)],
      ['Duración', dias + (dias === 1 ? ' día' : ' días')],
      ['Huéspedes', String(personas)],
      [
        'Habitación',
        seleccionada
          ? seleccionada.numero + ' · ' + seleccionada.tipo
          : 'Sin seleccionar'
      ]
    ];

    filas.forEach(function (fila) {
      var linea = componentes.crearElemento('div', 'resumen-estancia__fila');
      linea.appendChild(componentes.crearElemento('span', null, fila[0]));
      linea.appendChild(componentes.crearElemento('strong', null, fila[1]));
      cuerpo.appendChild(linea);
    });

    var detalle = componentes.crearElemento('div', 'resumen-pago');

    if (seleccionada) {
      var etiquetaBase = desglose.proporcional
        ? 'Alojamiento (' + dias + ' de 7 días)'
        : 'Alojamiento (' + desglose.semanas + ' semana' +
          (desglose.semanas === 1 ? '' : 's') +
          (desglose.diasExtra ? ' + ' + desglose.diasExtra + ' días extra' : '') + ')';

      detalle.appendChild(
        lineaResumen(etiquetaBase, formato.precio(desglose.base))
      );

      desglose.servicios.forEach(function (servicio) {
        detalle.appendChild(
          lineaResumen(servicio.nombre, formato.precio(servicio.precio))
        );
      });

      var total = componentes.crearElemento('div', 'resumen-pago__total');
      total.appendChild(componentes.crearElemento('span', null, 'Total a pagar'));
      total.appendChild(
        componentes.crearElemento('span', null, formato.precio(desglose.total))
      );
      detalle.appendChild(total);

      cuerpo.appendChild(detalle);

      var boton = componentes.crearElemento(
        'button',
        'btn btn-marca w-100 mt-3',
        'Reservar ahora'
      );
      boton.type = 'button';
      boton.id = 'botonReservar';
      boton.addEventListener('click', reservar);
      cuerpo.appendChild(boton);

      cuerpo.appendChild(
        componentes.crearElemento(
          'p',
          'texto-ayuda',
          'El pago se realiza en el siguiente paso. No se cobra en este momento.'
        )
      );
    } else {
      cuerpo.appendChild(
        componentes.crearEstadoVacio(
          'Sin habitaciones disponibles',
          'Pruebe con otra fecha o con menos personas.'
        )
      );
    }

    tarjeta.appendChild(cuerpo);
    panelResumen.appendChild(tarjeta);
  }

  /**
   * Crea una linea del resumen.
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

  /**
   * Cotiza en la API y guarda la seleccion para el pago.
   */
  function reservar() {
    var sesion = SYFT.sesion.obtener();
    if (!sesion) {
      SYFT.auth.abrir({
        modo: 'entrar',
        onExito: function () {
          window.location.reload();
        }
      });
      return;
    }

    if (!seleccionada) {
      componentes.mostrarAlerta(alerta, 'Seleccione una habitación disponible.', 'error');
      return;
    }

    var boton = document.getElementById('botonReservar');
    var marcados = serviciosMarcados().map(function (servicio) {
      return servicio.id_servicio;
    });

    boton.disabled = true;
    boton.textContent = 'Calculando…';
    alerta.hidden = true;

    api
      .cotizar({
        idHabitacion: seleccionada.id_habitacion,
        fechaInicio: rango.entrada,
        fechaFin: rango.salida,
        numPersonas: personas,
        servicios: marcados
      })
      .then(function (cotizacion) {
        SYFT.cotizacion.guardar({
          hotel: {
            id: hotel.id_hotel,
            nombre: hotel.nombre,
            ciudad: hotel.ciudad,
            imagen: hotel.imagen
          },
          cotizacion: cotizacion,
          idUsuario: sesion.idUsuario,
          idMetodoPago: 1
        });
        window.location.href = 'cliente-pago.html';
      })
      .catch(function (error) {
        componentes.mostrarAlerta(alerta, error.message, 'error');
        boton.disabled = false;
        boton.textContent = 'Reservar ahora';
      });
  }

  /**
   * Pinta las resenas del hotel y el permiso de eliminacion.
   * @param {Array} resenas Resenas devueltas por la API.
   */
  function pintarResenas(resenas) {
    var contenedor = document.getElementById('contenedorResenas');
    contenedor.innerHTML = '';

    var promedio = resenas.length
      ? resenas.reduce(function (suma, resena) {
          return suma + Number(resena.calificacion);
        }, 0) / resenas.length
      : 0;

    document.getElementById('resumenResenas').textContent = resenas.length
      ? resenas.length + ' reseñas · promedio ' + promedio.toFixed(1) + ' de 5'
      : 'Todavía no hay reseñas de este hotel.';

    if (!resenas.length) {
      contenedor.appendChild(
        componentes.crearEstadoVacio('Sin reseñas', 'Sea el primero en comentar su estadía.')
      );
      return;
    }

    var sesion = SYFT.sesion.obtener();

    resenas.forEach(function (resena) {
      contenedor.appendChild(
        componentes.crearResena(
          {
            id: resena.id_resena,
            autor: resena.autor,
            calificacion: resena.calificacion,
            fecha: resena.fecha,
            texto: resena.comentario || ''
          },
          {
            puedeEliminar: Boolean(
              sesion && (sesion.rol === 'admin' || sesion.idUsuario === resena.id_usuario)
            ),
            onEliminar: function (seleccionadaResena) {
              if (window.confirm('¿Desea eliminar la reseña de ' + seleccionadaResena.autor + '?')) {
                api
                  .eliminarResena(seleccionadaResena.id)
                  .then(function () {
                    cargarResenas();
                    componentes.mostrarAlerta(
                      alertaResena,
                      'La reseña se eliminó correctamente.',
                      'exito'
                    );
                  })
                  .catch(function (error) {
                    componentes.mostrarAlerta(alertaResena, error.message, 'error');
                  });
              }
            }
          }
        )
      );
    });
  }

  /**
   * Consulta las resenas del hotel en la API.
   */
  function cargarResenas() {
    api
      .resenasHotel(hotel.id_hotel)
      .then(pintarResenas)
      .catch(function (error) {
        componentes.mostrarAlerta(alertaResena, error.message, 'error');
      });
  }

  document.getElementById('formularioResena').addEventListener('submit', function (evento) {
    evento.preventDefault();

    var texto = document.getElementById('textoResena');
    var formulario = document.getElementById('formularioResena');
    var sesion = SYFT.sesion.obtener();

    validacion.limpiarFormulario(formulario);

    if (!sesion) {
      SYFT.auth.abrir({ modo: 'entrar' });
      return;
    }

    if (texto.value.trim().length < 10) {
      validacion.marcarError(texto, 'Escriba un comentario de al menos 10 caracteres.');
      componentes.mostrarAlerta(alertaResena, 'El comentario es demasiado corto.', 'error');
      return;
    }

    var idHabitacion = seleccionada
      ? seleccionada.id_habitacion
      : (hotel.habitaciones[0] || {}).id_habitacion;

    api
      .crearResena(hotel.id_hotel, {
        idUsuario: sesion.idUsuario,
        idHabitacion: idHabitacion,
        calificacion: Number(document.getElementById('calificacionResena').value),
        comentario: texto.value.trim()
      })
      .then(function () {
        texto.value = '';
        cargarResenas();
        componentes.mostrarAlerta(alertaResena, 'Su reseña se publicó correctamente.', 'exito');
      })
      .catch(function (error) {
        componentes.mostrarAlerta(alertaResena, error.message, 'error');
      });
  });

  /**
   * Carga el hotel y los servicios en paralelo.
   */
  function cargar() {
    Promise.all([api.hotel(idHotel), api.servicios()])
      .then(function (resultados) {
        hotel = resultados[0];
        servicios = resultados[1];
        pintarHotel();
        pintarHabitaciones();
        pintarServicios();
        pintarResumen();
        cargarResenas();
      })
      .catch(function (error) {
        componentes.mostrarAlerta(alerta, error.message, 'error');
        listaHabitaciones.appendChild(
          componentes.crearEstadoVacio(
            'No se pudo cargar el hotel',
            'Verifique la conexión con la API.'
          )
        );
      });
  }

  if (!SYFT.sesion.obtener()) {
    window.location.replace(
      'user-search.html?auth=1'
    );
  } else {
    cargar();
  }
})();
