# STAYFLOW Web

Front-end del sistema de reservas hoteleras **STAYFLOW**, proyecto formativo de SYFT Solutions
para la ficha 3186606 del SENA.

- **Aprendiz:** Stiven Sepúlveda Benavides
- **Evidencias:** GA7-220501096-AA4-EV02 (verificación de componentes front-end) y
  GA7-220501096-AA4-EV03 (componente front-end del proyecto)
- **Stack:** HTML5, CSS3, JavaScript (ES5), Bootstrap 5.3.3

## Requisitos

- Un navegador actual (Chrome, Edge o Firefox).
- La API del repositorio `stayflow-api` en ejecución (`http://127.0.0.1:3000/api/v1`).
- MySQL 8.0 con la base `stayflow` y la migración `sql/06_migracion_semanal.sql`.

## Ejecución

El sitio es estático, pero necesita la API para cargar hoteles, tarifas y reservas. Desde la
raíz del repositorio:

```bash
npm start                  # API en http://127.0.0.1:3000
python -m http.server 8080 # web en http://127.0.0.1:8080
```

También se puede publicar `web/` con cualquier servidor estático y ajustar `URL_API` en
`js/datos.js` si la API queda en otro equipo.

La portada y el buscador consultan la API; el inicio de sesión es simulado y se resuelve en
un modal. Las reservas que crea la web se guardan en MySQL con su pago y su factura.

## Estructura

```text
stayflow-web/
  index.html                 Portada con galería y hoteles destacados
  login.html                 Inicio de sesión (cliente o administrador)
  admin/
    admin.html               Panel administrativo único
    admin-registro.html      Redirección de la pantalla retirada
  user/
    user-search.html         Buscador de hoteles
    hotel-detail.html        Detalle, habitaciones, servicios y reseñas
    cliente-pago.html        Pago con el desglose de la estancia
    cliente-reserva.html     Recibo, impresión y cancelación
  css/
    base.css                 Variables, tipografía y estructura
    componentes.css          Catálogo de componentes
    login.css                Pantalla de acceso
    admin.css                Panel administrativo
    user.css                 Pantallas del cliente
  js/
    formato.js               Formato de moneda y fechas
    validacion.js            Reglas de validación reutilizables
    datos.js                 API, cálculo semanal y cotización
    componentes.js           Catálogo de componentes de interfaz
    app.js                   Sesión, modal de acceso y arranque común
    inicio.js                Hoteles destacados de la portada
    login.js                 Acceso del panel administrativo
    busqueda.js              Filtros del buscador
    hotel.js                 Detalle, tarifas y reseñas
    pago.js                  Pago y validación de tarjeta
    reserva.js               Recibo de la reserva
    admin.js                 Panel administrativo
  imgs/
    Logo.png                 Logotipo de SYFT Solutions
    hoteles/                 Imágenes de los hoteles y la galería
```

## Catálogo de componentes

| Código | Componente | Archivo |
|--------|------------|---------|
| C-01 | Barra de navegación | `componentes.js` |
| C-02 | Pie de página | `componentes.js` |
| C-03 | Insignia de estado | `componentes.js` |
| C-04 | Tarjeta de hotel | `componentes.js` |
| C-05 | Tabla de datos | `componentes.js` |
| C-06 | Tarjeta de resumen | `componentes.js` |
| C-07 | Reseña con permiso de borrado | `componentes.js` |
| C-08 | Resumen de pago | `componentes.js` |
| C-09 | Alerta en línea | `componentes.js` |
| C-10 | Modal de formulario | `componentes.js` |
| C-11 | Campo de formulario | `validacion.js` |
| C-12 | Grupo de acciones | `admin.js` |

## Correcciones frente a la maqueta original

| Código | Defecto | Corrección |
|--------|---------|------------|
| D-01 | `admin.html` cargaba `/admin.js`, que no existía | Se creó `js/admin.js` con indicadores, tablas, modales y acciones |
| D-02 | Rutas absolutas `/css`, `/imgs`, `/login.html` | Rutas relativas en todas las pantallas |
| D-03 | Dos paneles administrativos duplicados | Se unificó en `admin.html`; la pantalla vieja redirige |
| D-04 | "Eliminar reseña" visible para cualquier cliente | El botón solo se genera para el autor o el administrador |
| D-05 | Total del pago $132.986 no coincidía con la reserva $750.000 | Una sola fórmula: tarifa semanal + días extra + servicios |
| D-06 | `elminarHabitacion()` mal escrito | `eliminarHabitacion()` con acción real |
| D-07 | Formularios sin validación | Validación de fechas, documento, tarjeta y longitudes |

## Repositorio

<https://github.com/StivenSepulveda/stayflow-api> (carpeta `web/`).
