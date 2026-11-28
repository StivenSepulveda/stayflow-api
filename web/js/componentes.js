/**
 * STAYFLOW - Catalogo de componentes de interfaz.
 * Cada funcion construye un fragmento de interfaz reutilizable y lo
 * devuelve como nodo del DOM. Las pantallas solo deciden que componente
 * usar y con que datos, nunca como dibujarlo.
 */
window.SYFT = window.SYFT || {};

SYFT.componentes = (function () {
  'use strict';

  var formato = SYFT.formato;

  /**
   * Crea un elemento con clases y texto opcional.
   * @param {string} etiqueta Nombre de la etiqueta HTML.
   * @param {string} [clases] Clases separadas por espacio.
   * @param {string} [texto] Contenido de texto.
   * @returns {HTMLElement} Elemento creado.
   */
  function crearElemento(etiqueta, clases, texto) {
    var elemento = document.createElement(etiqueta);
    if (clases) {
      elemento.className = clases;
    }
    if (texto !== undefined && texto !== null) {
      elemento.textContent = texto;
    }
    return elemento;
  }

  /**
   * C-01 Barra de navegacion.
   * @param {Object} opciones Datos de la barra.
   * @param {string} opciones.titulo Texto junto al logo.
   * @param {string} opciones.enlaceMarca Destino al pulsar la marca.
   * @param {Object|null} opciones.sesion Sesion activa o null para invitado.
   * @param {Function} [opciones.onEntrar] Accion del boton Iniciar sesion.
   * @param {Function} [opciones.onSalir] Accion del boton Cerrar sesion.
   * @returns {HTMLElement} Barra lista para insertar.
   */
  function crearBarraNavegacion(opciones) {
    var barra = crearElemento('header', 'barra-navegacion');

    var marca = crearElemento('a', 'barra-navegacion__marca');
    marca.href = opciones.enlaceMarca;

    var logo = crearElemento('img', 'barra-navegacion__logo');
    logo.src = opciones.rutaLogo;
    logo.alt = 'Logotipo de SYFT Solutions';

    marca.appendChild(logo);
    marca.appendChild(crearElemento('span', null, opciones.titulo));

    var acciones = crearElemento('div', 'barra-navegacion__acciones');
    var sesion = opciones.sesion;

    if (sesion) {
      var usuario = crearElemento('span', 'barra-navegacion__usuario');
      usuario.appendChild(
        crearElemento(
          'span',
          'barra-navegacion__avatar',
          sesion.nombre.charAt(0).toUpperCase()
        )
      );
      usuario.appendChild(crearElemento('strong', null, sesion.nombre));
      usuario.appendChild(
        crearElemento('span', null, '(' + (sesion.rol === 'admin' ? 'Administrador' : 'Cliente') + ')')
      );

      var salir = crearElemento('button', 'btn-contorno', 'Cerrar sesión');
      salir.type = 'button';
      salir.addEventListener('click', opciones.onSalir);

      acciones.appendChild(usuario);
      acciones.appendChild(salir);
    } else {
      var invitado = crearElemento('span', 'barra-navegacion__usuario');
      invitado.appendChild(crearElemento('span', 'barra-navegacion__avatar', '?'));
      invitado.appendChild(crearElemento('strong', null, 'Invitado'));

      var entrar = crearElemento('button', 'btn-contorno', 'Iniciar sesión');
      entrar.type = 'button';
      entrar.addEventListener('click', opciones.onEntrar);

      acciones.appendChild(invitado);
      acciones.appendChild(entrar);
    }

    barra.appendChild(marca);
    barra.appendChild(acciones);
    return barra;
  }

  /**
   * C-02 Pie de pagina.
   * @returns {HTMLElement} Pie institucional.
   */
  function crearPiePagina() {
    var pie = crearElemento('footer', 'pie-pagina');
    var anio = new Date().getFullYear();
    pie.appendChild(crearElemento('strong', null, 'SYFT Solutions'));
    pie.appendChild(
      crearElemento(
        'span',
        null,
        ' · STAYFLOW · ' + anio + ' · Proyecto formativo SENA ficha 3186606'
      )
    );
    return pie;
  }

  /**
   * C-03 Insignia de estado.
   * @param {string} texto Texto visible.
   * @param {string} [tipo] neutra, exito, alerta o estrella.
   * @returns {HTMLElement} Insignia.
   */
  function crearInsignia(texto, tipo) {
    return crearElemento('span', 'insignia insignia--' + (tipo || 'neutra'), texto);
  }

  /**
   * C-04 Tarjeta de hotel.
   * @param {Object} hotel Datos del hotel que devuelve la API.
   * @param {Object} opciones Opciones de la tarjeta.
   * @param {Function} [opciones.onSeleccionar] Accion al elegir el hotel.
   * @returns {HTMLElement} Tarjeta completa.
   */
  function crearTarjetaHotel(hotel, opciones) {
    var tarjeta = crearElemento('article', 'tarjeta-hotel');
    tarjeta.setAttribute('data-hotel', String(hotel.id_hotel));

    var imagen = crearElemento('img', 'tarjeta-hotel__imagen');
    imagen.src = SYFT.rutas.imagen(hotel.imagen);
    imagen.alt = 'Fotografía de ' + hotel.nombre;
    imagen.loading = 'lazy';

    var cuerpo = crearElemento('div', 'tarjeta-hotel__cuerpo');
    cuerpo.appendChild(crearElemento('h3', 'tarjeta-hotel__nombre', hotel.nombre));
    cuerpo.appendChild(
      crearElemento(
        'p',
        'tarjeta-hotel__ubicacion',
        hotel.ciudad + ' · Categoría ' + (hotel.categoria || '—') + ' estrellas'
      )
    );

    var servicios = crearElemento('div', 'tarjeta-hotel__servicios');
    var calificacion = Number(hotel.calificacion) || 0;
    servicios.appendChild(
      crearInsignia(
        calificacion > 0 ? '★ ' + calificacion.toFixed(1) : 'Nuevo',
        'estrella'
      )
    );
    (hotel.servicios || []).forEach(function (servicio) {
      servicios.appendChild(crearInsignia(servicio, 'neutra'));
    });
    cuerpo.appendChild(servicios);

    if (hotel.descripcion) {
      cuerpo.appendChild(crearElemento('p', 'tarjeta-hotel__descripcion', hotel.descripcion));
    }

    var precio = crearElemento('p', 'tarjeta-hotel__precio');
    precio.appendChild(
      document.createTextNode('Desde ' + formato.precio(hotel.precio_desde))
    );
    precio.appendChild(crearElemento('span', null, ' por semana'));
    cuerpo.appendChild(precio);

    var acciones = crearElemento('div', 'tarjeta-hotel__acciones');
    var ver = crearElemento('button', 'btn btn-marca btn-sm', 'Ver habitaciones');
    ver.type = 'button';
    ver.addEventListener('click', function () {
      if (opciones.onSeleccionar) {
        opciones.onSeleccionar(hotel);
      }
    });
    acciones.appendChild(ver);

    tarjeta.appendChild(imagen);
    tarjeta.appendChild(cuerpo);
    tarjeta.appendChild(acciones);

    if (opciones.onSeleccionar) {
      tarjeta.classList.add('tarjeta-hotel--enlazada');
      tarjeta.addEventListener('click', function (evento) {
        if (evento.target.closest('button')) {
          return;
        }
        opciones.onSeleccionar(hotel);
      });
    }

    return tarjeta;
  }

  /**
   * C-05 Tabla de datos.
   * @param {Object} opciones Configuracion de la tabla.
   * @param {Array<string>} opciones.columnas Titulos de las columnas.
   * @param {Array<Array>} opciones.filas Filas con textos o nodos.
   * @param {string} [opciones.mensajeVacio] Texto si no hay filas.
   * @returns {HTMLElement} Tabla lista para insertar.
   */
  function crearTabla(opciones) {
    var contenedor = crearElemento('div', 'panel-admin__scroll');
    var tabla = crearElemento('table', 'tabla-datos' + (opciones.clase ? ' ' + opciones.clase : ''));

    var encabezado = crearElemento('thead');
    var filaTitulos = crearElemento('tr');
    opciones.columnas.forEach(function (titulo) {
      filaTitulos.appendChild(crearElemento('th', null, titulo));
    });
    encabezado.appendChild(filaTitulos);
    tabla.appendChild(encabezado);

    var cuerpo = crearElemento('tbody');
    if (!opciones.filas.length) {
      var filaVacia = crearElemento('tr');
      var celdaVacia = crearElemento(
        'td',
        'tabla-datos__vacio',
        opciones.mensajeVacio || 'No hay registros para mostrar.'
      );
      celdaVacia.colSpan = opciones.columnas.length;
      filaVacia.appendChild(celdaVacia);
      cuerpo.appendChild(filaVacia);
    } else {
      opciones.filas.forEach(function (datos) {
        var fila = crearElemento('tr');
        datos.forEach(function (dato) {
          var celda = crearElemento('td');
          if (dato instanceof Node) {
            celda.appendChild(dato);
          } else {
            celda.textContent = dato;
          }
          fila.appendChild(celda);
        });
        cuerpo.appendChild(fila);
      });
    }
    tabla.appendChild(cuerpo);
    contenedor.appendChild(tabla);
    return contenedor;
  }

  /**
   * C-06 Tarjeta de resumen para indicadores.
   * @param {Object} dato Etiqueta, valor y detalle del indicador.
   * @returns {HTMLElement} Tarjeta.
   */
  function crearTarjetaResumen(dato) {
    var tarjeta = crearElemento('div', 'tarjeta-resumen');
    tarjeta.appendChild(crearElemento('span', 'tarjeta-resumen__etiqueta', dato.etiqueta));
    tarjeta.appendChild(crearElemento('strong', 'tarjeta-resumen__valor', dato.valor));
    tarjeta.appendChild(crearElemento('span', 'tarjeta-resumen__detalle', dato.detalle));
    return tarjeta;
  }

  /**
   * C-07 Resena de un hotel.
   * El boton de eliminar solo se crea cuando el usuario tiene permiso.
   * @param {Object} resena Datos de la resena.
   * @param {Object} opciones Permisos y acciones.
   * @param {boolean} opciones.puedeEliminar Si el usuario puede borrarla.
   * @param {Function} [opciones.onEliminar] Accion al pulsar eliminar.
   * @returns {HTMLElement} Resena.
   */
  function crearResena(resena, opciones) {
    var contenedor = crearElemento('article', 'resena');

    var avatar = crearElemento('div', 'resena__avatar', formato.iniciales(resena.autor));

    var cuerpo = crearElemento('div', 'resena__cuerpo');
    var autor = crearElemento('div', 'resena__autor');
    autor.appendChild(document.createTextNode(resena.autor));
    autor.appendChild(crearElemento('span', 'resena__fecha', formato.fechaLarga(resena.fecha)));
    autor.appendChild(crearElemento('span', 'insignia insignia--estrella', formato.estrellas(resena.calificacion)));
    cuerpo.appendChild(autor);
    cuerpo.appendChild(crearElemento('p', 'resena__texto', resena.texto));

    contenedor.appendChild(avatar);
    contenedor.appendChild(cuerpo);

    if (opciones && opciones.puedeEliminar) {
      var acciones = crearElemento('div', 'resena__acciones');
      var eliminar = crearElemento('button', 'btn btn-sm btn-outline-danger', 'Eliminar reseña');
      eliminar.type = 'button';
      eliminar.setAttribute('aria-label', 'Eliminar la reseña de ' + resena.autor);
      eliminar.addEventListener('click', function () {
        if (opciones.onEliminar) {
          opciones.onEliminar(resena);
        }
      });
      acciones.appendChild(eliminar);
      contenedor.appendChild(acciones);
    }

    return contenedor;
  }

  /**
   * C-08 Resumen de pago con desglose.
   * @param {Object} resumen Filas del desglose y total.
   * @param {Array<Object>} resumen.filas Elementos {etiqueta, valor}.
   * @param {number} resumen.total Total en pesos.
   * @returns {HTMLElement} Bloque de resumen.
   */
  function crearResumenPago(resumen) {
    var bloque = crearElemento('div', 'resumen-pago');

    resumen.filas.forEach(function (fila) {
      var linea = crearElemento('div', 'resumen-pago__fila');
      linea.appendChild(crearElemento('span', null, fila.etiqueta));
      linea.appendChild(crearElemento('strong', null, formato.precio(fila.valor)));
      bloque.appendChild(linea);
    });

    var total = crearElemento('div', 'resumen-pago__total');
    total.appendChild(crearElemento('span', null, 'Total a pagar'));
    total.appendChild(crearElemento('span', null, formato.precio(resumen.total)));
    bloque.appendChild(total);

    return bloque;
  }

  /**
   * C-09 Alerta en linea.
   * @param {string} [mensaje] Texto inicial.
   * @param {string} [tipo] exito o error.
   * @returns {HTMLElement} Alerta oculta lista para usar.
   */
  function crearAlerta(mensaje, tipo) {
    var alerta = crearElemento('div', 'alerta' + (tipo ? ' alerta--' + tipo : ''));
    alerta.setAttribute('role', 'alert');
    alerta.hidden = !mensaje;
    alerta.textContent = mensaje || '';
    return alerta;
  }

  /**
   * Cambia el mensaje y la visibilidad de una alerta existente.
   * @param {HTMLElement} alerta Elemento creado con crearAlerta.
   * @param {string} mensaje Texto a mostrar.
   * @param {string} [tipo] exito o error.
   * @returns {void}
   */
  function mostrarAlerta(alerta, mensaje, tipo) {
    alerta.className = 'alerta' + (tipo ? ' alerta--' + tipo : '');
    alerta.textContent = mensaje;
    alerta.hidden = false;
  }

  /**
   * C-10 Modal de formulario.
   * @param {Object} opciones Configuracion del modal.
   * @param {string} opciones.id Identificador unico.
   * @param {string} opciones.titulo Titulo del encabezado.
   * @param {HTMLElement} opciones.cuerpo Contenido del formulario.
   * @param {Function} opciones.onGuardar Accion del boton Guardar.
   * @returns {Object} Objeto con elemento, abrir y cerrar.
   */
  function crearModal(opciones) {
    var modal = crearElemento('div', 'modal fade');
    modal.id = opciones.id;
    modal.tabIndex = -1;
    modal.setAttribute('aria-hidden', 'true');

    var dialogo = crearElemento('div', 'modal-dialog modal-dialog-centered');
    var contenido = crearElemento('div', 'modal-content modal-contenido');

    var cabecera = crearElemento('div', 'modal-header');
    cabecera.appendChild(crearElemento('h5', 'modal-title', opciones.titulo));
    var cerrar = crearElemento('button', 'btn-close btn-close-white');
    cerrar.type = 'button';
    cerrar.setAttribute('data-bs-dismiss', 'modal');
    cerrar.setAttribute('aria-label', 'Cerrar');
    cabecera.appendChild(cerrar);

    var cuerpo = crearElemento('div', 'modal-body');
    cuerpo.appendChild(opciones.cuerpo);

    var pie = crearElemento('div', 'modal-footer');
    var cancelar = crearElemento('button', 'btn btn-light', 'Cancelar');
    cancelar.type = 'button';
    cancelar.setAttribute('data-bs-dismiss', 'modal');
    var guardar = crearElemento('button', 'btn btn-marca', 'Guardar');
    guardar.type = 'button';
    guardar.addEventListener('click', opciones.onGuardar);
    pie.appendChild(cancelar);
    pie.appendChild(guardar);

    contenido.appendChild(cabecera);
    contenido.appendChild(cuerpo);
    contenido.appendChild(pie);
    dialogo.appendChild(contenido);
    modal.appendChild(dialogo);

    var instancia = null;

    /**
     * Abre el modal usando la API de Bootstrap.
     * @returns {void}
     */
    function abrir() {
      if (!instancia) {
        instancia = new window.bootstrap.Modal(modal);
      }
      instancia.show();
    }

    /**
     * Cierra el modal.
     * @returns {void}
     */
    function cerrarModal() {
      if (instancia) {
        instancia.hide();
      }
    }

    return { elemento: modal, abrir: abrir, cerrar: cerrarModal };
  }

  /**
   * C-11 Estado vacio.
   * @param {string} titulo Titulo del estado.
   * @param {string} texto Texto de apoyo.
   * @returns {HTMLElement} Bloque.
   */
  function crearEstadoVacio(titulo, texto) {
    var bloque = crearElemento('div', 'estado-vacio');
    bloque.appendChild(crearElemento('strong', null, titulo));
    bloque.appendChild(document.createTextNode(texto));
    return bloque;
  }

  /**
   * Inserta un componente en un contenedor identificado por selector.
   * @param {string} selector Selector del contenedor.
   * @param {HTMLElement} componente Componente a insertar.
   * @returns {void}
   */
  function montar(selector, componente) {
    var contenedor = document.querySelector(selector);
    if (contenedor) {
      contenedor.innerHTML = '';
      contenedor.appendChild(componente);
    }
  }

  return {
    crearElemento: crearElemento,
    crearBarraNavegacion: crearBarraNavegacion,
    crearPiePagina: crearPiePagina,
    crearInsignia: crearInsignia,
    crearTarjetaHotel: crearTarjetaHotel,
    crearTabla: crearTabla,
    crearTarjetaResumen: crearTarjetaResumen,
    crearResena: crearResena,
    crearResumenPago: crearResumenPago,
    crearAlerta: crearAlerta,
    mostrarAlerta: mostrarAlerta,
    crearModal: crearModal,
    crearEstadoVacio: crearEstadoVacio,
    montar: montar
  };
})();
