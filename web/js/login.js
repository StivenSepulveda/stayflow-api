/**
 * STAYFLOW - Inicio de sesion.
 * Valida el formulario, guarda la sesion y redirige segun el rol.
 */
(function () {
  'use strict';

  var formulario = document.getElementById('formularioLogin');
  var cajaAlerta = document.getElementById('alertaLogin');
  var alerta = SYFT.componentes.crearAlerta();
  var validacion = SYFT.validacion;

  cajaAlerta.appendChild(alerta);

  var rolSolicitado = new URLSearchParams(window.location.search).get('rol');
  if (rolSolicitado === 'admin') {
    document.getElementById('tipoUsuario').value = 'admin';
  }

  /**
   * Valida los campos del formulario de acceso.
   * @returns {boolean} true si el formulario es valido.
   */
  function validar() {
    var usuario = document.getElementById('usuario');
    var clave = document.getElementById('clave');
    var correcto = true;

    validacion.limpiarFormulario(formulario);

    if (!validacion.requerido(usuario.value)) {
      validacion.marcarError(usuario, 'Escriba su usuario o correo electrónico.');
      correcto = false;
    }

    if (clave.value.length < 8) {
      validacion.marcarError(clave, 'La contraseña debe tener al menos 8 caracteres.');
      correcto = false;
    }

    return correcto;
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    if (!validar()) {
      SYFT.componentes.mostrarAlerta(
        alerta,
        'Revise los campos marcados antes de continuar.',
        'error'
      );
      return;
    }

    var tipo = document.getElementById('tipoUsuario').value;
    var usuario = document.getElementById('usuario').value.trim();

    SYFT.sesion.guardar({
      nombre: tipo === 'admin' ? 'Mario Lozano' : 'Juan Pérez',
      correo: usuario.indexOf('@') > -1 ? usuario : usuario + '@correo.com',
      rol: tipo
    });

    SYFT.componentes.mostrarAlerta(alerta, 'Autenticación satisfactoria. Redirigiendo…', 'exito');

    window.setTimeout(function () {
      SYFT.pagina.ir(tipo === 'admin' ? 'admin/admin.html' : 'user/user-search.html');
    }, 500);
  });
})();
