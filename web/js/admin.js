/**
 * STAYFLOW - Panel administrativo.
 * Archivo que faltaba en la maqueta original (admin.html lo cargaba y no
 * existia). Construye los indicadores, las secciones y los formularios
 * modales, y concentra las acciones de administracion.
 */
(function () {
  'use strict';

  var componentes = SYFT.componentes;
  var datos = SYFT.datos;
  var formato = SYFT.formato;
  var validacion = SYFT.validacion;

  var contenido = document.getElementById('contenidoPanel');
  var titulo = document.getElementById('tituloPanel');
  var descripcion = document.getElementById('descripcionPanel');
  var buscador = document.getElementById('buscadorPanel');
  var botonAccion = document.getElementById('botonAccionPanel');
  var contenedorModal = document.getElementById('contenedorModal');
  var pestanas = document.getElementById('pestanasAdmin');

  var seccionActiva = (window.location.hash || '#habitaciones').replace('#', '');

  var aviso = componentes.crearAlerta();
  contenido.parentNode.insertBefore(aviso, contenido);

  /**
   * Muestra un aviso sobre la tabla del panel.
   * @param {string} mensaje Texto del aviso.
   * @param {string} [tipo] exito o error.
   * @returns {void}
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
  function tabla(columnas, registros, mensajeVacio) {
    var visibles = filtrar(registros);
    return componentes.crearTabla({
      columnas: columnas,
      filas: visibles.map(function (registro) {
        return registro.celdas;
      }),
      mensajeVacio: mensajeVacio
    });
  }

  /**
   * Pinta los cuatro indicadores del encabezado.
   * @returns {void}
   */
  function pintarResumen() {
    var disponibles = datos.habitaciones.filter(function (habitacion) {
      return habitacion.estado === 'Disponible';
    }).length;

    var ocupadas = datos.habitaciones.length - disponibles;
    var activas = datos.reservas.filter(function (reserva) {
      return reserva.estado !== 'Cancelada';
    }).length;
    var ingresos = datos.pagos.reduce(function (suma, pago) {
      return suma + pago.monto;
    }, 0);

    var contenedor = document.getElementById('resumenAdmin');
    contenedor.innerHTML = '';
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Habitaciones disponibles',
        valor: String(disponibles),
        detalle: 'de ' + datos.habitaciones.length + ' registradas'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Habitaciones ocupadas',
        valor: String(ocupadas),
        detalle: 'con huésped en curso'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Reservas activas',
        valor: String(activas),
        detalle: 'pendientes, confirmadas y en curso'
      })
    );
    contenedor.appendChild(
      componentes.crearTarjetaResumen({
        etiqueta: 'Ingresos registrados',
        valor: formato.precio(ingresos),
        detalle: datos.pagos.length + ' pagos'
      })
    );
  }

  /* -------------------- Habitaciones -------------------- */

  /**
   * Seccion de habitaciones.
   * @returns {HTMLElement} Tabla de habitaciones.
   */
  function seccionHabitaciones() {
    var registros = datos.habitaciones.map(function (habitacion) {
      return {
        texto: habitacion.numero + ' ' + habitacion.tipo + ' ' + habitacion.estado,
        celdas: [
          habitacion.numero,
          habitacion.tipo,
          String(habitacion.capacidad),
          formato.precio(habitacion.precio),
          componentes.crearInsignia(
            habitacion.estado,
            habitacion.estado === 'Disponible' ? 'exito' : 'alerta'
          ),
          grupo([
            boton('Editar', 'btn-outline-secondary', function () {
              abrirModalHabitacion(habitacion);
            }),
            boton('Eliminar', 'btn-outline-danger', function () {
              eliminarHabitacion(habitacion);
            })
          ])
        ]
      };
    });

    return tabla(
      ['Número', 'Tipo', 'Capacidad', 'Precio', 'Estado', 'Acciones'],
      registros,
      'No hay habitaciones que coincidan con la búsqueda.'
    );
  }

  /**
   * Elimina una habitacion previa confirmacion.
   * @param {Object} habitacion Habitacion seleccionada.
   * @returns {void}
   */
  function eliminarHabitacion(habitacion) {
    if (!window.confirm('¿Eliminar la habitación ' + habitacion.numero + '?')) {
      return;
    }
    var posicion = datos.habitaciones.indexOf(habitacion);
    datos.habitaciones.splice(posicion, 1);
    notificar('Habitación ' + habitacion.numero + ' eliminada.');
    pintarResumen();
    pintarSeccion();
  }

  /**
   * Abre el formulario modal de habitacion.
   * @param {Object} [habitacion] Habitacion a editar; vacio para crear.
   * @returns {void}
   */
  function abrirModalHabitacion(habitacion) {
    var edicion = Boolean(habitacion);

    var cuerpo = componentes.crearElemento('div');
    cuerpo.innerHTML =
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="numeroHabitacion">Número</label>' +
      '  <input class="campo__control" id="numeroHabitacion" type="text" maxlength="6">' +
      '  <span class="campo__error">Escriba el número de la habitación.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="tipoHabitacion">Tipo</label>' +
      '  <select class="campo__control" id="tipoHabitacion">' +
      '    <option>Doble</option><option>Suite</option>' +
      '    <option>Sencilla</option><option>Familiar</option>' +
      '  </select>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="capacidadHabitacion">Capacidad</label>' +
      '  <input class="campo__control" id="capacidadHabitacion" type="number" min="1" max="6" value="2">' +
      '  <span class="campo__error">La capacidad debe estar entre 1 y 6 personas.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="precioHabitacion">Precio por noche (COP)</label>' +
      '  <input class="campo__control" id="precioHabitacion" type="number" min="0" step="1000" value="150000">' +
      '  <span class="campo__error">El precio debe ser mayor que cero.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="estadoHabitacion">Estado</label>' +
      '  <select class="campo__control" id="estadoHabitacion">' +
      '    <option>Disponible</option><option>Ocupada</option>' +
      '  </select>' +
      '</div>';

    if (edicion) {
      cuerpo.querySelector('#numeroHabitacion').value = habitacion.numero;
      cuerpo.querySelector('#tipoHabitacion').value = habitacion.tipo;
      cuerpo.querySelector('#capacidadHabitacion').value = habitacion.capacidad;
      cuerpo.querySelector('#precioHabitacion').value = habitacion.precio;
      cuerpo.querySelector('#estadoHabitacion').value = habitacion.estado;
    }

    contenedorModal.innerHTML = '';

    var modal = componentes.crearModal({
      id: 'modalHabitacion',
      titulo: edicion ? 'Editar habitación' : 'Nueva habitación',
      cuerpo: cuerpo,
      onGuardar: function () {
        var numero = cuerpo.querySelector('#numeroHabitacion');
        var capacidad = cuerpo.querySelector('#capacidadHabitacion');
        var precio = cuerpo.querySelector('#precioHabitacion');
        var correcto = true;

        cuerpo.querySelectorAll('.campo--error').forEach(function (campo) {
          campo.classList.remove('campo--error');
        });

        if (!validacion.requerido(numero.value)) {
          validacion.marcarError(numero, 'Escriba el número de la habitación.');
          correcto = false;
        }

        var personas = Number(capacidad.value);
        if (!(personas >= 1 && personas <= 6)) {
          validacion.marcarError(capacidad, 'La capacidad debe estar entre 1 y 6 personas.');
          correcto = false;
        }

        var tarifa = Number(precio.value);
        if (!(tarifa > 0)) {
          validacion.marcarError(precio, 'El precio debe ser mayor que cero.');
          correcto = false;
        }

        if (!correcto) {
          return;
        }

        var datosHabitacion = {
          hotelId: edicion ? habitacion.hotelId : 1,
          numero: numero.value.trim(),
          tipo: cuerpo.querySelector('#tipoHabitacion').value,
          capacidad: personas,
          precio: tarifa,
          estado: cuerpo.querySelector('#estadoHabitacion').value
        };

        if (edicion) {
          Object.assign(habitacion, datosHabitacion);
          notificar('Habitación ' + datosHabitacion.numero + ' actualizada.');
        } else {
          datosHabitacion.id = datos.habitaciones.length + 1;
          datos.habitaciones.push(datosHabitacion);
          notificar('Habitación ' + datosHabitacion.numero + ' creada.');
        }

        modal.cerrar();
        pintarResumen();
        pintarSeccion();
      }
    });

    contenedorModal.appendChild(modal.elemento);
    modal.abrir();
  }

  /* -------------------- Reservas -------------------- */

  /**
   * Seccion de reservas con sus acciones de estado.
   * @returns {HTMLElement} Tabla de reservas.
   */
  function seccionReservas() {
    var registros = datos.reservas.map(function (reserva) {
      var tipoInsignia =
        reserva.estado === 'Cancelada'
          ? 'alerta'
          : reserva.estado === 'Pendiente'
          ? 'neutra'
          : 'exito';

      return {
        texto: reserva.id + ' ' + reserva.cliente + ' ' + reserva.habitacion + ' ' + reserva.estado,
        celdas: [
          reserva.id,
          reserva.cliente,
          reserva.habitacion,
          formato.fechaCorta(reserva.entrada),
          formato.fechaCorta(reserva.salida),
          formato.precio(reserva.total),
          componentes.crearInsignia(reserva.estado, tipoInsignia),
          grupo([
            boton('Check-in', 'btn-outline-success', function () {
              cambiarEstado(reserva, 'En curso');
            }),
            boton('Check-out', 'btn-outline-secondary', function () {
              cambiarEstado(reserva, 'Finalizada');
            }),
            boton('Cancelar', 'btn-outline-danger', function () {
              if (window.confirm('¿Cancelar la reserva ' + reserva.id + '?')) {
                cambiarEstado(reserva, 'Cancelada');
              }
            })
          ])
        ]
      };
    });

    return tabla(
      ['Reserva', 'Cliente', 'Habitación', 'Inicio', 'Fin', 'Total', 'Estado', 'Acciones'],
      registros,
      'No hay reservas que coincidan con la búsqueda.'
    );
  }

  /**
   * Cambia el estado de una reserva y refresca la tabla.
   * @param {Object} reserva Reserva seleccionada.
   * @param {string} estado Nuevo estado.
   * @returns {void}
   */
  function cambiarEstado(reserva, estado) {
    reserva.estado = estado;
    notificar('Reserva ' + reserva.id + ' pasó a estado ' + estado + '.');
    pintarResumen();
    pintarSeccion();
  }

  /**
   * Abre el formulario modal para crear una reserva.
   * @returns {void}
   */
  function abrirModalReserva() {
    var cuerpo = componentes.crearElemento('div');
    cuerpo.innerHTML =
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="clienteReserva">Cliente</label>' +
      '  <input class="campo__control" id="clienteReserva" type="text">' +
      '  <span class="campo__error">Escriba el nombre del cliente.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="documentoReserva">Documento</label>' +
      '  <input class="campo__control" id="documentoReserva" type="text" inputmode="numeric">' +
      '  <span class="campo__error">El documento debe tener entre 6 y 12 dígitos.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="hotelReserva">Hotel</label>' +
      '  <select class="campo__control" id="hotelReserva"></select>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="habitacionReserva">Habitación</label>' +
      '  <select class="campo__control" id="habitacionReserva"></select>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="entradaReserva">Fecha de inicio</label>' +
      '  <input class="campo__control" id="entradaReserva" type="date">' +
      '  <span class="campo__error">Indique una fecha de inicio válida.</span>' +
      '</div>' +
      '<div class="campo">' +
      '  <label class="campo__etiqueta" for="salidaReserva">Fecha de salida</label>' +
      '  <input class="campo__control" id="salidaReserva" type="date">' +
      '  <span class="campo__error">La salida debe ser posterior a la entrada.</span>' +
      '</div>' +
      '<div class="alerta" id="totalReservaModal">Total calculado: —</div>';

    var selectHotel = cuerpo.querySelector('#hotelReserva');
    var selectHabitacion = cuerpo.querySelector('#habitacionReserva');
    var entrada = cuerpo.querySelector('#entradaReserva');
    var salida = cuerpo.querySelector('#salidaReserva');
    var cajaTotal = cuerpo.querySelector('#totalReservaModal');

    datos.hoteles.forEach(function (hotel) {
      var opcion = document.createElement('option');
      opcion.value = String(hotel.id);
      opcion.textContent = hotel.nombre;
      selectHotel.appendChild(opcion);
    });

    /**
     * Rellena las habitaciones del hotel seleccionado.
     * @returns {void}
     */
    function cargarHabitaciones() {
      var hotelId = Number(selectHotel.value);
      selectHabitacion.innerHTML = '';
      datos.habitacionesDe(hotelId).forEach(function (habitacion) {
        var opcion = document.createElement('option');
        opcion.value = String(habitacion.id);
        opcion.textContent =
          habitacion.numero + ' · ' + habitacion.tipo + ' · ' + formato.precio(habitacion.precio);
        selectHabitacion.appendChild(opcion);
      });
      actualizarTotal();
    }

    /**
     * Recalcula el total mostrado en el modal.
     * @returns {void}
     */
    function actualizarTotal() {
      var hotel = datos.buscarHotel(Number(selectHotel.value));
      var noches = formato.noches(entrada.value, salida.value);
      var total = datos.calcularTotal({ precioNoche: hotel.precioNoche, noches: noches });
      cajaTotal.textContent =
        'Total calculado: ' + formato.precio(total) + ' (' + noches + ' noches)';
    }

    selectHotel.addEventListener('change', cargarHabitaciones);
    entrada.addEventListener('change', actualizarTotal);
    salida.addEventListener('change', actualizarTotal);

    // Fechas sugeridas: manana y seis dias despues.
    var hoy = new Date();
    var inicio = new Date(hoy.getTime() + 86400000);
    var fin = new Date(hoy.getTime() + 6 * 86400000);
    entrada.value = inicio.toISOString().slice(0, 10);
    salida.value = fin.toISOString().slice(0, 10);

    cargarHabitaciones();
    contenedorModal.innerHTML = '';

    var modal = componentes.crearModal({
      id: 'modalReserva',
      titulo: 'Nueva reserva',
      cuerpo: cuerpo,
      onGuardar: function () {
        var cliente = cuerpo.querySelector('#clienteReserva');
        var documento = cuerpo.querySelector('#documentoReserva');
        var correcto = true;

        cuerpo.querySelectorAll('.campo--error').forEach(function (campo) {
          campo.classList.remove('campo--error');
        });

        if (!validacion.requerido(cliente.value)) {
          validacion.marcarError(cliente, 'Escriba el nombre del cliente.');
          correcto = false;
        }

        if (!validacion.documento(documento.value)) {
          validacion.marcarError(documento, 'El documento debe tener entre 6 y 12 dígitos.');
          correcto = false;
        }

        if (!validacion.rangoFechas(entrada.value, salida.value)) {
          validacion.marcarError(salida, 'La salida debe ser posterior a la entrada.');
          correcto = false;
        }

        if (!correcto) {
          return;
        }

        var hotel = datos.buscarHotel(Number(selectHotel.value));
        var habitacion = datos.habitaciones.filter(function (item) {
          return item.id === Number(selectHabitacion.value);
        })[0];
        var noches = formato.noches(entrada.value, salida.value);

        datos.reservas.push({
          id: 'R-' + String(datos.reservas.length + 1).padStart(3, '0'),
          cliente: cliente.value.trim(),
          documento: documento.value.trim(),
          hotelId: hotel.id,
          habitacion: habitacion.numero,
          entrada: entrada.value,
          salida: salida.value,
          estado: 'Pendiente',
          total: datos.calcularTotal({ precioNoche: habitacion.precio, noches: noches })
        });

        modal.cerrar();
        notificar('Reserva registrada para ' + cliente.value.trim() + '.');
        pintarResumen();
        pintarSeccion();
      }
    });

    contenedorModal.appendChild(modal.elemento);
    modal.abrir();
  }

  /* -------------------- Pagos, clientes y servicios -------------------- */

  /**
   * Seccion de pagos registrados.
   * @returns {HTMLElement} Tabla de pagos.
   */
  function seccionPagos() {
    var registros = datos.pagos.map(function (pago) {
      return {
        texto: pago.id + ' ' + pago.cliente + ' ' + pago.metodo,
        celdas: [
          pago.id,
          pago.reserva,
          pago.cliente,
          formato.fechaCorta(pago.fecha),
          formato.precio(pago.monto),
          pago.metodo
        ]
      };
    });

    return tabla(
      ['Pago', 'Reserva', 'Cliente', 'Fecha', 'Monto', 'Método'],
      registros,
      'No hay pagos registrados.'
    );
  }

  /**
   * Seccion de clientes derivada de las reservas.
   * @returns {HTMLElement} Tabla de clientes.
   */
  function seccionClientes() {
    var acumulado = {};

    datos.reservas.forEach(function (reserva) {
      if (!acumulado[reserva.documento]) {
        acumulado[reserva.documento] = {
          nombre: reserva.cliente,
          documento: reserva.documento,
          reservas: 0,
          total: 0
        };
      }
      acumulado[reserva.documento].reservas += 1;
      acumulado[reserva.documento].total += reserva.total;
    });

    var registros = Object.keys(acumulado).map(function (documento) {
      var cliente = acumulado[documento];
      return {
        texto: cliente.nombre + ' ' + cliente.documento,
        celdas: [
          cliente.nombre,
          cliente.documento,
          String(cliente.reservas),
          formato.precio(cliente.total),
          grupo([
            boton('Historial', 'btn-outline-secondary', function () {
              notificar(
                cliente.nombre + ' tiene ' + cliente.reservas + ' reservas por ' +
                  formato.precio(cliente.total) + '.'
              );
            })
          ])
        ]
      };
    });

    return tabla(
      ['Cliente', 'Documento', 'Reservas', 'Valor reservado', 'Acciones'],
      registros,
      'No hay clientes registrados.'
    );
  }

  /**
   * Seccion de proximos movimientos del hotel.
   * @returns {HTMLElement} Dos tablas de llegadas y salidas.
   */
  function seccionMovimientos() {
    var ordenadas = datos.reservas.slice().sort(function (a, b) {
      return a.entrada < b.entrada ? -1 : 1;
    });

    var llegadas = ordenadas
      .filter(function (reserva) {
        return reserva.estado !== 'Cancelada' && reserva.estado !== 'Finalizada';
      })
      .map(function (reserva) {
        return {
          texto: reserva.cliente + ' ' + reserva.habitacion,
          celdas: [
            formato.fechaCorta(reserva.entrada),
            reserva.cliente,
            reserva.habitacion,
            reserva.estado
          ]
        };
      });

    var salidas = ordenadas
      .filter(function (reserva) {
        return reserva.estado !== 'Cancelada';
      })
      .map(function (reserva) {
        return {
          texto: reserva.cliente + ' ' + reserva.habitacion,
          celdas: [
            formato.fechaCorta(reserva.salida),
            reserva.cliente,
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
      tabla(['Fecha', 'Cliente', 'Habitación', 'Estado'], llegadas, 'No hay llegadas programadas.')
    );

    columnaSalidas.appendChild(
      componentes.crearElemento('h3', 'tarjeta__titulo', 'Próximas salidas')
    );
    columnaSalidas.appendChild(
      tabla(['Fecha', 'Cliente', 'Habitación', 'Estado'], salidas, 'No hay salidas programadas.')
    );

    fila.appendChild(columnaLlegadas);
    fila.appendChild(columnaSalidas);
    return fila;
  }

  /**
   * Seccion de servicios adicionales.
   * @returns {HTMLElement} Tabla de servicios.
   */
  function seccionServicios() {
    var registros = datos.servicios.map(function (servicio) {
      return {
        texto: servicio.habitacion + ' ' + servicio.servicio,
        celdas: [
          servicio.habitacion,
          servicio.servicio,
          formato.fechaCorta(servicio.fecha),
          formato.precio(servicio.monto)
        ]
      };
    });

    return tabla(
      ['Habitación', 'Servicio', 'Fecha', 'Monto'],
      registros,
      'No hay servicios registrados.'
    );
  }

  /* -------------------- Navegacion entre secciones -------------------- */

  var SECCIONES = {
    habitaciones: {
      etiqueta: 'Habitaciones',
      titulo: 'Gestión de habitaciones',
      descripcion: 'Alta, edición y retiro de habitaciones del hotel.',
      pintar: seccionHabitaciones,
      accion: { texto: 'Nueva habitación', alPulsar: abrirModalHabitacion }
    },
    reservas: {
      etiqueta: 'Reservas',
      titulo: 'Gestión de reservas',
      descripcion: 'Control de llegadas, salidas y cancelaciones.',
      pintar: seccionReservas,
      accion: { texto: 'Nueva reserva', alPulsar: abrirModalReserva }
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
      descripcion: 'Consumos cargados a las habitaciones.',
      pintar: seccionServicios
    }
  };

  /**
   * Pinta las pestanas del panel y marca la activa.
   * @returns {void}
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
   * @returns {void}
   */
  function pintarSeccion() {
    var seccion = SECCIONES[seccionActiva] || SECCIONES.habitaciones;

    titulo.textContent = seccion.titulo;
    descripcion.textContent = seccion.descripcion;

    if (seccion.accion) {
      botonAccion.hidden = false;
      botonAccion.textContent = seccion.accion.texto;
      botonAccion.onclick = function () {
        seccion.accion.alPulsar();
      };
    } else {
      botonAccion.hidden = true;
      botonAccion.onclick = null;
    }

    contenido.innerHTML = '';
    contenido.appendChild(seccion.pintar());
  }

  buscador.addEventListener('input', pintarSeccion);

  document.getElementById('fechaPanel').textContent = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  if (!SECCIONES[seccionActiva]) {
    seccionActiva = 'habitaciones';
  }

  pintarResumen();
  pintarPestanas();
  pintarSeccion();
})();
