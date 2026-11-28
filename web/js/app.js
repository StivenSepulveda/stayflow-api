/**
 * STAYFLOW - Arranque comun de las pantallas.
 * Resuelve la sesion, monta la barra y el pie, construye el modal de
 * acceso compartido y aplica las reglas de visibilidad por rol.
 */
window.SYFT = window.SYFT || {};

SYFT.sesion = (function () {
  'use strict';

  var CLAVE = 'stayflow.sesion';
  var VERSION = 2;
  var USUARIO_CLIENTE = 7;
  var USUARIO_ADMIN = 6;

  /**
   * Lee la sesion guardada en el navegador.
   * Descarta las sesiones de versiones anteriores para que no queden
   * usuarios viejos (por ejemplo, el administrador de la maqueta).
   * @returns {Object|null} Sesion activa o null si no hay ninguna.
   */
  function obtener() {
    try {
      var texto = window.localStorage.getItem(CLAVE);
      if (!texto) {
        return null;
      }
      var sesion = JSON.parse(texto);
      if (!sesion || !sesion.rol || Number(sesion.version) !== VERSION) {
        window.localStorage.removeItem(CLAVE);
        return null;
      }
      return sesion;
    } catch (error) {
      return null;
    }
  }

  /**
   * Guarda la sesion del usuario.
   * @param {Object} sesion Datos de la sesion.
   * @returns {Object} Sesion guardada.
   */
  function guardar(sesion) {
    var esAdmin = sesion.rol === 'admin';
    var normalizada = {
      nombre: sesion.nombre,
      correo: sesion.correo,
      rol: esAdmin ? 'admin' : 'cliente',
      idUsuario: Number(sesion.idUsuario) || (esAdmin ? USUARIO_ADMIN : USUARIO_CLIENTE),
      version: VERSION
    };
    window.localStorage.setItem(CLAVE, JSON.stringify(normalizada));
    return normalizada;
  }

  /** Elimina la sesion guardada. */
  function cerrar() {
    window.localStorage.removeItem(CLAVE);
  }

  /**
   * Indica si el usuario es administrador.
   * @returns {boolean} true para administradores.
   */
  function esAdmin() {
    var sesion = obtener();
    return Boolean(sesion && sesion.rol === 'admin');
  }

  /**
   * Indica si el usuario puede modificar un contenido propio.
   * @param {string} propietario Nombre del autor del contenido.
   * @returns {boolean} true si tiene permiso.
   */
  function puedeModificar(propietario) {
    var sesion = obtener();
    return Boolean(
      sesion && (sesion.rol === 'admin' || sesion.nombre === propietario)
    );
  }

  return {
    obtener: obtener,
    guardar: guardar,
    cerrar: cerrar,
    esAdmin: esAdmin,
    puedeModificar: puedeModificar
  };
})();

SYFT.auth = (function () {
  'use strict';

  var prefijo = '';
  var modal = null;
  var instancia = null;
  var alTerminar = null;

  /**
   * Devuelve el contenedor del modal; lo construye la primera vez.
   * @returns {HTMLElement} Modal listo para mostrar.
   */
  function construir() {
    if (modal) {
      return modal;
    }

    modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'modalAcceso';
    modal.tabIndex = -1;
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '  <div class="modal-content modal-contenido modal-acceso">' +
      '    <div class="modal-header">' +
      '      <h5 class="modal-title">Acceso a STAYFLOW</h5>' +
      '      <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"' +
      '        aria-label="Cerrar"></button>' +
      '    </div>' +
      '    <div class="modal-body">' +
      '      <p class="modal-acceso__texto">Ingrese con su cuenta o cree una nueva para reservar.</p>' +
      '      <div class="modal-acceso__tabs" role="tablist">' +
      '        <button type="button" class="modal-acceso__tab activo" data-modo="entrar">Iniciar sesión</button>' +
      '        <button type="button" class="modal-acceso__tab" data-modo="registro">Crear cuenta</button>' +
      '      </div>' +
      '      <form id="formEntrar" class="modal-acceso__form" novalidate>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="accesoCorreo">Usuario o correo electrónico</label>' +
      '          <input class="campo__control" id="accesoCorreo" type="text" autocomplete="username"' +
      '            placeholder="admin o admin@stayflow.com">' +
      '          <span class="campo__error">Escriba su usuario o correo.</span>' +
      '        </div>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="accesoClave">Contraseña</label>' +
      '          <input class="campo__control" id="accesoClave" type="password"' +
      '            autocomplete="current-password" placeholder="Mínimo 8 caracteres">' +
      '          <span class="campo__error">La contraseña debe tener al menos 8 caracteres.</span>' +
      '        </div>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="accesoRol">Ingresar como</label>' +
      '          <select class="campo__control" id="accesoRol">' +
      '            <option value="cliente">Cliente</option>' +
      '            <option value="admin">Administrador</option>' +
      '          </select>' +
      '        </div>' +
      '        <div id="alertaAcceso" class="mb-2"></div>' +
      '        <button type="submit" class="btn btn-marca w-100">Entrar</button>' +
      '      </form>' +
      '      <form id="formRegistro" class="modal-acceso__form" hidden novalidate>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="registroNombre">Nombre completo</label>' +
      '          <input class="campo__control" id="registroNombre" type="text" placeholder="Su nombre">' +
      '          <span class="campo__error">Escriba su nombre.</span>' +
      '        </div>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="registroCorreo">Correo electrónico</label>' +
      '          <input class="campo__control" id="registroCorreo" type="email" placeholder="correo@ejemplo.com">' +
      '          <span class="campo__error">Escriba un correo válido.</span>' +
      '        </div>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="registroClave">Contraseña</label>' +
      '          <input class="campo__control" id="registroClave" type="password" placeholder="Mínimo 8 caracteres">' +
      '          <span class="campo__error">La contraseña debe tener al menos 8 caracteres.</span>' +
      '        </div>' +
      '        <div class="campo">' +
      '          <label class="campo__etiqueta" for="registroClave2">Confirmar contraseña</label>' +
      '          <input class="campo__control" id="registroClave2" type="password" placeholder="Repita la contraseña">' +
      '          <span class="campo__error">Las contraseñas no coinciden.</span>' +
      '        </div>' +
      '        <div id="alertaRegistro" class="mb-2"></div>' +
      '        <button type="submit" class="btn btn-marca w-100">Crear cuenta</button>' +
      '      </form>' +
      '      <p class="modal-acceso__nota">Acceso de demostración: cualquier correo y una contraseña de 8 caracteres.</p>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(modal);

    var alertaEntrar = SYFT.componentes.crearAlerta();
    var alertaRegistro = SYFT.componentes.crearAlerta();
    modal.querySelector('#alertaAcceso').appendChild(alertaEntrar);
    modal.querySelector('#alertaRegistro').appendChild(alertaRegistro);

    Array.prototype.forEach.call(
      modal.querySelectorAll('.modal-acceso__tab'),
      function (boton) {
        boton.addEventListener('click', function () {
          cambiarModo(boton.getAttribute('data-modo'));
        });
      }
    );

    modal.querySelector('#formEntrar').addEventListener('submit', function (evento) {
      evento.preventDefault();
      entrar(alertaEntrar);
    });

    modal.querySelector('#formRegistro').addEventListener('submit', function (evento) {
      evento.preventDefault();
      registrar(alertaRegistro);
    });

    return modal;
  }

  /**
   * Alterna entre el formulario de ingreso y el de registro.
   * @param {string} modo entrar o registro.
   */
  function cambiarModo(modo) {
    var esRegistro = modo === 'registro';
    Array.prototype.forEach.call(
      modal.querySelectorAll('.modal-acceso__tab'),
      function (boton) {
        boton.classList.toggle(
          'activo',
          boton.getAttribute('data-modo') === modo
        );
      }
    );
    modal.querySelector('#formEntrar').hidden = esRegistro;
    modal.querySelector('#formRegistro').hidden = !esRegistro;
  }

  /**
   * Completa el flujo cuando el acceso es correcto.
   * @param {Object} sesion Sesion creada.
   */
  function finalizar(sesion) {
    var siguiente = alTerminar;
    alTerminar = null;
    if (instancia) {
      instancia.hide();
    }
    if (sesion.rol === 'admin') {
      window.location.href = prefijo + 'admin/admin.html';
      return;
    }
    if (siguiente) {
      siguiente(sesion);
    } else {
      window.location.reload();
    }
  }

  /**
   * Valida y guarda el ingreso simulado.
   * @param {HTMLElement} alerta Caja de mensajes.
   */
  function entrar(alerta) {
    var formulario = modal.querySelector('#formEntrar');
    var correo = modal.querySelector('#accesoCorreo');
    var clave = modal.querySelector('#accesoClave');
    var rol = modal.querySelector('#accesoRol').value;
    var usuario = correo.value.trim();
    var valido = true;

    SYFT.validacion.limpiarFormulario(formulario);

    if (!SYFT.validacion.requerido(usuario)) {
      SYFT.validacion.marcarError(correo, 'Escriba su usuario o correo.');
      valido = false;
    }
    if (clave.value.length < 8) {
      SYFT.validacion.marcarError(clave, 'La contraseña debe tener al menos 8 caracteres.');
      valido = false;
    }
    if (!valido) {
      SYFT.componentes.mostrarAlerta(alerta, 'Revise los datos de acceso.', 'error');
      return;
    }

    var sesion = SYFT.sesion.guardar({
      nombre: rol === 'admin' ? 'Mario Lozano' : 'Juan Pérez',
      correo: usuario.indexOf('@') > -1 ? usuario : usuario + '@stayflow.local',
      rol: rol
    });

    finalizar(sesion);
  }

  /**
   * Valida y guarda el registro simulado.
   * @param {HTMLElement} alerta Caja de mensajes.
   */
  function registrar(alerta) {
    var formulario = modal.querySelector('#formRegistro');
    var nombre = modal.querySelector('#registroNombre');
    var correo = modal.querySelector('#registroCorreo');
    var clave = modal.querySelector('#registroClave');
    var clave2 = modal.querySelector('#registroClave2');
    var valido = true;

    SYFT.validacion.limpiarFormulario(formulario);

    if (!SYFT.validacion.requerido(nombre.value)) {
      SYFT.validacion.marcarError(nombre, 'Escriba su nombre.');
      valido = false;
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(correo.value.trim())) {
      SYFT.validacion.marcarError(correo, 'Escriba un correo válido.');
      valido = false;
    }
    if (clave.value.length < 8) {
      SYFT.validacion.marcarError(clave, 'La contraseña debe tener al menos 8 caracteres.');
      valido = false;
    }
    if (clave.value !== clave2.value) {
      SYFT.validacion.marcarError(clave2, 'Las contraseñas no coinciden.');
      valido = false;
    }
    if (!valido) {
      SYFT.componentes.mostrarAlerta(alerta, 'Revise los datos de la cuenta.', 'error');
      return;
    }

    var boton = formulario.querySelector('button[type="submit"]');
    var partes = nombre.value.trim().split(/\s+/);
    var nombres = partes.shift();
    var apellidos = partes.join(' ') || 'Sin apellido';

    boton.disabled = true;
    boton.textContent = 'Creando cuenta…';

    SYFT.api
      .registrar({
        nombres: nombres,
        apellidos: apellidos,
        email: correo.value.trim()
      })
      .then(function (usuario) {
        var sesion = SYFT.sesion.guardar({
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: 'cliente',
          idUsuario: usuario.idUsuario
        });
        finalizar(sesion);
      })
      .catch(function (error) {
        SYFT.componentes.mostrarAlerta(alerta, error.message, 'error');
        boton.disabled = false;
        boton.textContent = 'Crear cuenta';
      });
  }

  return {
    /**
     * Configura el prefijo de rutas del modal.
     * @param {string} valor "" o "../".
     */
    configurar: function (valor) {
      prefijo = valor || '';
    },

    /**
     * Abre el modal de acceso.
     * @param {Object} [opciones] Callback y modo inicial.
     */
    abrir: function (opciones) {
      var configuracion = opciones || {};
      alTerminar = configuracion.onExito || null;
      construir();
      cambiarModo(configuracion.modo || 'entrar');
      if (!instancia) {
        instancia = new window.bootstrap.Modal(modal);
      }
      instancia.show();
    },

    /** Cierra el modal si esta abierto. */
    cerrar: function () {
      if (instancia) {
        instancia.hide();
      }
    },

    prefijo: function () {
      return prefijo;
    }
  };
})();

SYFT.pagina = (function () {
  'use strict';

  var componentes = SYFT.componentes;
  var prefijoActual = '';

  /**
   * Monta la estructura comun de una pantalla.
   * @param {Object} [opciones] Configuracion de la pantalla.
   * @returns {boolean} false si la pagina redirigio por falta de sesion.
   */
  function iniciar(opciones) {
    var configuracion = opciones || {};
    var prefijo = configuracion.prefijo || '';
    prefijoActual = prefijo;
    SYFT.rutas.prefijo = prefijo;
    SYFT.auth.configurar(prefijo);

    if (configuracion.limpiarSesion) {
      SYFT.sesion.cerrar();
    }

    var sesion = SYFT.sesion.obtener();

    if (configuracion.requiereRol === 'admin' && (!sesion || sesion.rol !== 'admin')) {
      window.location.replace(prefijo + 'login.html?rol=admin');
      return false;
    }

    if (configuracion.requiereSesion && !sesion) {
      window.location.replace(
        prefijo + (configuracion.destinoSinSesion || 'index.html?auth=1')
      );
      return false;
    }

    componentes.montar(
      '[data-componente="barra"]',
      componentes.crearBarraNavegacion({
        titulo: configuracion.titulo || 'STAYFLOW',
        enlaceMarca: prefijo + (configuracion.enlaceMarca || 'index.html'),
        sesion: sesion,
        rutaLogo: prefijo + 'imgs/Logo.png',
        onEntrar: function () {
          SYFT.auth.abrir({
            modo: 'entrar',
            onExito: function () {
              if (configuracion.destinoAcceso) {
                window.location.href = prefijo + configuracion.destinoAcceso;
              } else {
                window.location.reload();
              }
            }
          });
        },
        onSalir: function () {
          SYFT.sesion.cerrar();
          window.location.href = prefijo + 'index.html';
        }
      })
    );

    componentes.montar('[data-componente="pie"]', componentes.crearPiePagina());
    aplicarRol(sesion ? sesion.rol : 'invitado');

    if (configuracion.abrirAcceso) {
      SYFT.auth.abrir({ modo: 'entrar' });
    }

    return true;
  }

  /**
   * Oculta o muestra los bloques reservados a un rol.
   * @param {string} rol Rol activo.
   */
  function aplicarRol(rol) {
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-solo-admin]'),
      function (elemento) {
        elemento.hidden = rol !== 'admin';
      }
    );
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-solo-cliente]'),
      function (elemento) {
        elemento.hidden = rol === 'admin';
      }
    );
  }

  /**
   * Redirige a otra pantalla usando rutas relativas.
   * @param {string} destino Ruta de destino.
   */
  function ir(destino) {
    window.location.href = destino;
  }

  return {
    iniciar: iniciar,
    aplicarRol: aplicarRol,
    ir: ir,
    prefijo: function () {
      return prefijoActual;
    }
  };
})();
