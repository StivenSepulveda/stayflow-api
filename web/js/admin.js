/**
 * STAYFLOW - Panel administrativo.
 * Consulta la API y pinta los indicadores, los hoteles con sus
 * habitaciones y las tablas de reservas, pagos, clientes y servicios.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var api = SYFT.api;
  var formato = SYFT.formato;

  var contenido = document.getElementById('contenidoPanel');
  var titulo = document.getElementById('tituloPanel');
  var descripcion = document.getElementById('descripcionPanel');
  var buscador = document.getElementById('buscadorPanel');
  var botonAccion = document.getElementById('botonAccionPanel');
  var pestanas = document.getElementById('pestanasAdmin');

  var seccionActiva = (window.location.hash || '#hoteles').replace('#', '');

  var aviso = componentes.crearAlerta();
  contenido.parentNode.insertBefore(aviso, contenido);

  var estado = {
    hoteles: [],
    reservas: [],
    pagos: [],
    clientes: [],
    consumos: [],
    cargando: true
  };

  /**
   * Muestra un aviso sobre la tabla del panel.
   * @param {string} mensaje Texto del aviso.
   * @param {string} [tipo] exito o error.
   */
  function notificar(mensaje, tipo) {
    componentes.mostrarAlerta(aviso, mensaje, tipo || 'exito');
    window.setTimeout(function () {
      aviso.hidden = true;
    }, 5000);
  }

  /**
   * Crea un boton pequeno para las celdas de accion.
   * @param {string} texto Texto del boton.
   * @param {string} clases Clases de Bootstrap.
   * @param {Function} alPulsar Manejador del clic.
   * @returns {HTMLElement} Boton.
   */
  function boton(texto, clases, alPulsar) {
    var elemento = componentes.crearElemento('button', 'btn ' + clases, texto);
    elemento.type = 'button';
    elemento.addEventListener('click', alPulsar);
    return elemento;
  }

  /**
   * Agrupa varios botones en una celda.
   * @param {Array<HTMLElement>} botones Botones a agrupar.
   * @returns {HTMLElement} Contenedor flexible.
   */
  function grupo(botones) {
    var contenedor = componentes.crearElemento('div', 'grupo-acciones');
    botones.forEach(function (elemento) {
      contenedor.appendChild(elemento);
    });
    return contenedor;
  }

  /**
   * Filtra los registros por el texto del buscador.
   * @param {Array<Object>} registros Registros con texto y celdas.
   * @returns {Array<Object>} Registros visibles.
   */
  function filtrar(registros) {
    var texto = buscador.value.trim().toLowerCase();
    if (!texto) {
      return registros;
    }
    return registros.filter(function (registro) {
      return registro.texto.toLowerCase().indexOf(texto) > -1;
    });
  }

  /**
   * Construye una tabla de la seccion con sus registros filtrados.
   * @param {Array<string>} columnas Titulos.
   * @param {Array<Object>} registros Datos de la tabla.
   * @param {string} mensajeVacio Texto cuando no hay filas.
   * @returns {HTMLElement} Tabla montada.
   */
  function tabla(columnas, registros, mensajeVacio, clase) {
    return componentes.crearTabla({
      columnas: columnas,
      filas: filtrar(registros).map(function (registro) {
        return registro.celdas;
      }),
      mensajeVacio: mensajeVacio,
      clase: clase
    });
  }

  /**
   * Pinta los cuatro indicadores del encabezado.
   */
  function pintarResumen() {
    var totalHabitaciones = 0;
    var disponibles = 0;

    estado.hoteles.forEach(function (hotel) {
      totalHabitaciones += Number(hotel.total_habitaciones) || 0;
      (hotel.habitaciones || []).forEach(function (habitacion) {
        if (habitacion.estado === 'Disponible') {
          disponibles += 1;
        }
      });
    });

    var activas = estado.reservas.filter(function (reserva) {
      return reserva.estado !== 'Cancelada' && reserva.estado !== 'Finalizada';
    }).length;

    var ingresos = estado.pagos
      .filter(function (pago) {
        return pago.estado === 'Completado';
      })
      .reduce(function (suma, pago) {
        return suma + Number(pago.total);
      }, 0);

    var contenedor = document.getElementById('resumenAdmin');
    contenedor.innerHTML = '';
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Habitaciones disponibles',
        valor: String(disponibles),
        detalle: 'de ' + totalHabitaciones + ' registradas'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Hoteles publicados',
        valor: String(estado.hoteles.length),
        detalle: 'con habitaciones y tarifas'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Reservas activas',
        valor: String(activas),
        detalle: 'pendientes y confirmadas'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Ingresos registrados',
        valor: formato.precio(ingresos),
        detalle: estado.pagos.length + ' pagos'
      })
    );
  }

  /* -------------------- Hoteles -------------------- */

  /**
   * Seccion de hoteles con sus habitaciones desplegables.
   * @returns {HTMLElement} Acordeon de hoteles.
   */
  function seccionHoteles() {
    var lista = componentes.crearElemento('div', 'acordeon-hoteles');

    estado.hoteles.forEach(function (hotel, indice) {
      var articulo = componentes.crearElemento('article', 'acordeon-hotel');
      articulo.setAttribute('data-hotel', String(hotel.id_hotel));

      var cabecera = componentes.crearElemento('button', 'acordeon-hotel__cabecera');
      cabecera.type = 'button';
      cabecera.setAttribute('aria-expanded', 'false');

      var imagen = componentes.crearElemento('img', 'acordeon-hotel__imagen');
      imagen.src = SYFT.rutas.imagen(hotel.imagen);
      imagen.alt = 'Fotografía de ' + hotel.nombre;

      var datos = componentes.crearElemento('div', 'acordeon-hotel__datos');
      datos.appendChild(componentes.crearElemento('strong', null, hotel.nombre));
      datos.appendChild(
        componentes.crearElemento(
          'span',
          null,
          hotel.ciudad + ' · Categoría ' + (hotel.categoria || '—') + ' estrellas'
        )
      );

      var etiquetas = componentes.crearElemento('div', 'acordeon-hotel__etiquetas');
      etiquetas.appendChild(
        componentes.crearInsignia(
          (hotel.habitaciones || []).length + ' habitaciones',
          'neutra'
        )
      );
      var calificacion = Number(hotel.calificacion) || 0;
      etiquetas.appendChild(
        componentes.crearInsignia(
          calificacion > 0 ? '★ ' + calificacion.toFixed(1) : 'Nuevo',
          'estrella'
        )
      );

      var flecha = componentes.crearElemento('span', 'acordeon-hotel__flecha', '⌄');

      cabecera.appendChild(imagen);
      cabecera.appendChild(datos);
      cabecera.appendChild(etiquetas);
      cabecera.appendChild(flecha);

      var cuerpo = componentes.crearElemento('div', 'acordeon-hotel__cuerpo');
      cuerpo.hidden = indice !== 0;

      var registros = (hotel.habitaciones || []).map(function (habitacion) {
        return {
          texto:
            habitacion.numero + ' ' + habitacion.tipo + ' ' + habitacion.estado,
          celdas: [
            habitacion.numero,
            habitacion.tipo,
            String(habitacion.capacidad),
            formato.precio(habitacion.precio_semana),
            formato.precio(habitacion.precio_dia_extra),
            componentes.crearInsignia(
              habitacion.estado,
              habitacion.estado === 'Disponible' ? 'exito' : 'alerta'
            )
          ]
        };
      });

      cuerpo.appendChild(
        tabla(
          ['Número', 'Tipo', 'Capacidad', 'Semana', 'Día extra', 'Estado'],
          registros,
          'Este hotel no tiene habitaciones que coincidan con la búsqueda.'
        )
      );

      cabecera.addEventListener('click', function () {
        var abierto = !cuerpo.hidden;
        cuerpo.hidden = abierto;
        articulo.classList.toggle('acordeon-hotel--abierto', !abierto);
        cabecera.setAttribute('aria-expanded', String(!abierto));
      });

      if (indice === 0) {
        articulo.classList.add('acordeon-hotel--abierto');
        cabecera.setAttribute('aria-expanded', 'true');
      }

      articulo.appendChild(cabecera);
      articulo.appendChild(cuerpo);
      lista.appendChild(articulo);
    });

    if (!estado.hoteles.length) {
      lista.appendChild(
        componentes.crearEstadoVacio('Sin hoteles', 'No hay hoteles publicados en la base.')
      );
    }

    return lista;
  }

  /* -------------------- Reservas -------------------- */

  /**
   * Cambia el estado de una reserva contra la API.
   * @param {Object} reserva Reserva seleccionada.
   * @param {string} nuevo Nuevo estado.
   */
  function cambiarEstado(reserva, nuevo) {
    api
      .cambiarEstado(reserva.id_reserva, nuevo)
      .then(function () {
        notificar('Reserva ' + reserva.id_reserva + ' pasó a estado ' + nuevo + '.');
        recargar();
      })
      .catch(function (error) {
        notificar(error.message, 'error');
      });
  }

  /**
   * Seccion de reservas con sus acciones de estado.
   * @returns {HTMLElement} Tabla de reservas.
   */
  function seccionReservas() {
    var registros = estado.reservas.map(function (reserva) {
      var tipoInsignia =
        reserva.estado === 'Cancelada'
          ? 'alerta'
          : reserva.estado === 'Pendiente'
          ? 'neutra'
          : 'exito';

      var acciones = [];

      if (reserva.estado === 'Pendiente') {
        acciones.push(
          boton('Registrar llegada', 'btn-outline-success', function () {
            cambiarEstado(reserva, 'Confirmada');
          })
        );
      }

      if (reserva.estado === 'Confirmada') {
        acciones.push(
          boton('Registrar salida', 'btn-outline-secondary', function () {
            cambiarEstado(reserva, 'Finalizada');
          })
        );
      }

      if (reserva.estado !== 'Cancelada' && reserva.estado !== 'Finalizada') {
        acciones.push(
          boton('Cancelar', 'btn-outline-danger', function () {
            if (window.confirm('¿Cancelar la reserva ' + reserva.id_reserva + '?')) {
              cambiarEstado(reserva, 'Cancelada');
            }
          })
        );
      }

      return {
        texto:
          reserva.id_reserva + ' ' + reserva.cliente + ' ' + reserva.hotel + ' ' +
          reserva.estado,
        celdas: [
          '#' + reserva.id_reserva,
          reserva.cliente,
          reserva.hotel,
          reserva.habitacion,
          formato.fechaCorta(reserva.fecha_inicio),
          formato.fechaCorta(reserva.fecha_fin),
          formato.precio(reserva.total),
          componentes.crearInsignia(reserva.estado, tipoInsignia),
          grupo(acciones)
        ]
      };
    });

    return tabla(
      ['Reserva', 'Cliente', 'Hotel', 'Habitación', 'Inicio', 'Fin', 'Total', 'Estado', 'Acciones'],
      registros,
      'No hay reservas que coincidan con la búsqueda.',
      'tabla-datos--ancha'
    );
  }

  /* -------------------- Pagos, clientes y servicios -------------------- */

  /**
   * Seccion de pagos registrados.
   * @returns {HTMLElement} Tabla de pagos.
   */
  function seccionPagos() {
    var registros = estado.pagos.map(function (pago) {
      return {
        texto: pago.id_pago + ' ' + pago.cliente + ' ' + pago.hotel + ' ' + pago.metodo,
        celdas: [
          '#' + pago.id_pago,
          pago.cliente,
          pago.hotel,
          formato.fechaCorta(pago.fecha_pago),
          formato.precio(pago.total),
          pago.metodo,
          componentes.crearInsignia(
            pago.estado,
            pago.estado === 'Completado' ? 'exito' : 'neutra'
          )
        ]
      };
    });

    return tabla(
      ['Pago', 'Cliente', 'Hotel', 'Fecha', 'Monto', 'Método', 'Estado'],
      registros,
      'No hay pagos registrados.'
    );
  }

  /**
   * Seccion de clientes con su actividad.
   * @returns {HTMLElement} Tabla de clientes.
   */
  function seccionClientes() {
    var registros = estado.clientes.map(function (cliente) {
      return {
        texto: cliente.cliente + ' ' + cliente.email + ' ' + cliente.numero_documento,
        celdas: [
          cliente.cliente,
          cliente.email,
          cliente.numero_documento,
          String(cliente.reservas),
          formato.precio(cliente.valor_reservado)
        ]
      };
    });

    return tabla(
      ['Cliente', 'Correo', 'Documento', 'Reservas', 'Valor reservado'],
      registros,
      'No hay clientes registrados.'
    );
  }

  /**
   * Seccion de proximos movimientos del hotel.
   * @returns {HTMLElement} Dos tablas de llegadas y salidas.
   */
  function seccionMovimientos() {
    var hoy = new Date().toISOString().slice(0, 10);
    var ordenadas = estado.reservas
      .filter(function (reserva) {
        return reserva.estado !== 'Cancelada';
      })
      .slice()
      .sort(function (a, b) {
        return a.fecha_inicio < b.fecha_inicio ? -1 : 1;
      });

    var llegadas = ordenadas
      .filter(function (reserva) {
        return reserva.fecha_inicio >= hoy;
      })
      .map(function (reserva) {
      return {
        texto: reserva.cliente + ' ' + reserva.hotel + ' ' + reserva.habitacion,
        celdas: [
          formato.fechaCorta(reserva.fecha_inicio),
          reserva.cliente,
          reserva.hotel,
          reserva.habitacion,
          reserva.estado
        ]
      };
    });

    var salidas = ordenadas
      .filter(function (reserva) {
        return reserva.fecha_fin >= hoy;
      })
      .map(function (reserva) {
      return {
        texto: reserva.cliente + ' ' + reserva.hotel + ' ' + reserva.habitacion,
        celdas: [
          formato.fechaCorta(reserva.fecha_fin),
          reserva.cliente,
          reserva.hotel,
          reserva.habitacion,
          reserva.estado
        ]
      };
    });

    var fila = componentes.crearElemento('div', 'row g-3');
    var columnaLlegadas = componentes.crearElemento('div', 'col-lg-6');
    var columnaSalidas = componentes.crearElemento('div', 'col-lg-6');

    columnaLlegadas.appendChild(
      componentes.crearElemento('h3', 'tarjeta__titulo', 'Próximas llegadas')
    );
    columnaLlegadas.appendChild(
      tabla(
        ['Fecha', 'Cliente', 'Hotel', 'Habitación', 'Estado'],
        llegadas,
        'No hay llegadas programadas.'
      )
    );

    columnaSalidas.appendChild(
      componentes.crearElemento('h3', 'tarjeta__titulo', 'Próximas salidas')
    );
    columnaSalidas.appendChild(
      tabla(
        ['Fecha', 'Cliente', 'Hotel', 'Habitación', 'Estado'],
        salidas,
        'No hay salidas programadas.'
      )
    );

    fila.appendChild(columnaLlegadas);
    fila.appendChild(columnaSalidas);
    return fila;
  }

  /**
   * Seccion de servicios adicionales consumidos.
   * @returns {HTMLElement} Tabla de consumos.
   */
  function seccionServicios() {
    var registros = estado.consumos.map(function (consumo) {
      return {
        texto: consumo.cliente + ' ' + consumo.servicio + ' ' + consumo.habitacion,
        celdas: [
          '#' + consumo.id_reserva,
          consumo.habitacion,
          consumo.servicio,
          formato.fechaCorta(consumo.fecha),
          formato.precio(consumo.monto)
        ]
      };
    });

    return tabla(
      ['Reserva', 'Habitación', 'Servicio', 'Fecha', 'Monto'],
      registros,
      'No hay servicios registrados.'
    );
  }

  /* -------------------- Navegacion entre secciones -------------------- */

  var SECCIONES = {
    hoteles: {
      etiqueta: 'Hoteles',
      titulo: 'Gestión de hoteles',
      descripcion: 'Hoteles publicados y sus habitaciones con tarifas semanales.',
      pintar: seccionHoteles
    },
    reservas: {
      etiqueta: 'Reservas',
      titulo: 'Gestión de reservas',
      descripcion: 'Control de llegadas, salidas y cancelaciones.',
      pintar: seccionReservas
    },
    pagos: {
      etiqueta: 'Pagos',
      titulo: 'Registro de pagos',
      descripcion: 'Pagos aplicados a las reservas del hotel.',
      pintar: seccionPagos
    },
    clientes: {
      etiqueta: 'Clientes',
      titulo: 'Clientes',
      descripcion: 'Clientes con reservas y valor reservado.',
      pintar: seccionClientes
    },
    movimientos: {
      etiqueta: 'Movimientos',
      titulo: 'Movimientos del día',
      descripcion: 'Próximas llegadas y salidas programadas.',
      pintar: seccionMovimientos
    },
    servicios: {
      etiqueta: 'Servicios',
      titulo: 'Servicios adicionales',
      descripcion: 'Consumos cargados a las reservas.',
      pintar: seccionServicios
    }
  };

  /**
   * Pinta las pestanas del panel y marca la activa.
   */
  function pintarPestanas() {
    pestanas.innerHTML = '';

    Object.keys(SECCIONES).forEach(function (clave) {
      var enlace = componentes.crearElemento(
        'button',
        'nav-link' + (clave === seccionActiva ? ' active' : ''),
        SECCIONES[clave].etiqueta
      );
      enlace.type = 'button';
      enlace.addEventListener('click', function () {
        seccionActiva = clave;
        window.location.hash = clave;
        pintarPestanas();
        pintarSeccion();
      });
      pestanas.appendChild(enlace);
    });
  }

  /**
   * Pinta el contenido de la seccion activa.
   */
  function pintarSeccion() {
    var seccion = SECCIONES[seccionActiva] || SECCIONES.hoteles;

    titulo.textContent = seccion.titulo;
    descripcion.textContent = seccion.descripcion;

    botonAccion.hidden = true;
    botonAccion.onclick = null;

    contenido.innerHTML = '';

    if (estado.cargando) {
      contenido.appendChild(
        componentes.crearEstadoVacio('Cargando información…', 'Consultando la API de STAYFLOW.')
      );
      return;
    }

    contenido.appendChild(seccion.pintar());
  }

  /**
   * Consulta todos los recursos del panel en paralelo.
   */
  function recargar() {
    estado.cargando = true;
    pintarSeccion();

    Promise.all([
      api.hotelesCompletos(),
      api.reservas('?limite=200'),
      api.pagos(),
      api.clientes(),
      api.consumos()
    ])
      .then(function (resultados) {
        estado.hoteles = resultados[0];
        estado.reservas = resultados[1];
        estado.pagos = resultados[2];
        estado.clientes = resultados[3];
        estado.consumos = resultados[4];
        estado.cargando = false;
        pintarResumen();
        pintarSeccion();
      })
      .catch(function (error) {
        estado.cargando = false;
        componentes.mostrarAlerta(aviso, error.message, 'error');
        contenido.innerHTML = '';
        contenido.appendChild(
          componentes.crearEstadoVacio(
            'No se pudo cargar el panel',
            'Verifique que la API esté encendida en http://127.0.0.1:3000.'
          )
        );
      });
  }

  buscador.addEventListener('input', function () {
    if (!estado.cargando) {
      pintarSeccion();
    }
  });

  document.getElementById('fechaPanel').textContent = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  if (!SECCIONES[seccionActiva]) {
    seccionActiva = 'hoteles';
  }

  pintarPestanas();
  recargar();
})();
