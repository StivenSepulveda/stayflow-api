# STAYFLOW API

API REST del sistema de reservas hoteleras **STAYFLOW**, proyecto formativo de SYFT Solutions
para la ficha 3186606 del SENA.

- **Aprendiz:** Stiven Sepúlveda Benavides
- **Evidencias:** GA7-220501096-AA2-EV01 (codificación de módulos), GA7-220501096-AA4-EV03
  (componente front-end) y GA7-220501096-AA5-EV04 (API)
- **Stack:** Node.js 22, Express 4.21, MySQL 8.0, ESLint 8 y Prettier 3

## Requisitos

- Node.js 22 o superior
- MySQL 8.0 con la base `stayflow` creada (scripts de la evidencia GA6-AA2-EV03)
- Usuario de aplicación `stayflow_app` con permisos de lectura y escritura

## Instalación

```bash
npm install
copy .env.example .env      # en Windows
```

Ajuste en `.env` el puerto y las credenciales de MySQL. El archivo `.env` no se versiona.

## Ejecución

```bash
npm start        # inicia el servidor en http://127.0.0.1:3000/api/v1
npm run dev      # reinicia automáticamente al guardar
npm run lint     # verifica las reglas de ESLint
npm run format   # aplica el formato de Prettier
```

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/salud` | Estado del servicio y versión de MySQL |
| GET | `/api/v1/hoteles` | Lista hoteles activos (filtros `ciudad`, `categoria`) |
| GET | `/api/v1/hoteles/:id` | Hotel con sus habitaciones |
| GET | `/api/v1/reservas` | Lista reservas (filtros `estado`, `idHotel`, `limite`) |
| GET | `/api/v1/reservas/estados` | Estados posibles de una reserva |
| GET | `/api/v1/reservas/:id` | Detalle de una reserva |
| POST | `/api/v1/reservas` | Crea reserva y pago pendiente en una transacción |
| PUT | `/api/v1/reservas/:id` | Actualiza fechas y número de personas |
| DELETE | `/api/v1/reservas/:id` | Cancela la reserva (borrado lógico) |

## Estructura

```
src/
  config/        variables de entorno y grupo de conexiones
  routes/        definición de rutas
  controllers/   traducción HTTP
  services/      reglas de negocio y transacciones
  repositories/  SQL
  middlewares/   manejo central de errores
  utils/         respuestas y errores de aplicación
```

Las dependencias solo apuntan hacia abajo: `routes` → `controllers` → `services` → `repositories`.

## Front-end

La carpeta `web/` contiene la interfaz de STAYFLOW construida con HTML5, CSS3, JavaScript
clásico y Bootstrap 5.3.3. No requiere compilación: se abre con doble clic sobre
`web/index.html` o se publica en cualquier servidor estático.

```
web/
  index.html          portada
  login.html          inicio de sesión
  user/               buscador, detalle del hotel, pago y resumen de la reserva
  admin/              panel administrativo con seis secciones
  css/                base, componentes, login, user y admin
  js/                 datos, formato, validación, componentes, sesión y pantallas
  imgs/               logotipo de SYFT Solutions
```

Los scripts se cargan en un orden fijo: `formato.js`, `validacion.js`, `datos.js`,
`componentes.js`, `app.js` y el archivo propio de cada pantalla. El objeto global `SYFT`
agrupa los módulos y evita el uso de variables sueltas.

La conexión con la API se controla con la constante `USAR_API` de `js/datos.js`. Con
`USAR_API = false` la interfaz trabaja con los datos de demostración y funciona sin servidor;
con `USAR_API = true` la lista de hoteles se consulta en `http://127.0.0.1:3000/api/v1`.

## Ejemplo de uso

```bash
curl -X POST http://127.0.0.1:3000/api/v1/reservas ^
  -H "Content-Type: application/json" ^
  -d "{\"idUsuario\":4,\"idHabitacion\":6,\"fechaInicio\":\"2027-02-01\",\"fechaFin\":\"2027-02-04\",\"numPersonas\":2}"
```

Respuesta:

```json
{
  "ok": true,
  "datos": {
    "id_reserva": 18,
    "cliente": "Jorge Perez",
    "hotel": "Hotel Vista Urbana",
    "habitacion": "102",
    "noches": 3,
    "total": "390000.00",
    "estado": "Pendiente"
  }
}
```

## Pruebas de la API

La carpeta `postman/` reúne la colección con la que se validó la API para la evidencia
GA7-220501096-AA5-EV04: quince peticiones agrupadas en cinco carpetas y treinta y seis
pruebas automáticas.

```
postman/
  stayflow_api.postman_collection.json     colección (5 carpetas, 15 peticiones)
  stayflow_local.postman_environment.json  entorno con la URL base
  ENDPOINT.txt                             documentación de los nueve servicios
  transcripcion.json                       respuestas reales de la ejecución
  salida_newman.txt                        resultado en consola
  reporte_newman.html                      reporte visual de la ejecución
```

Las peticiones se ejecutan en orden porque la reserva creada en `P08` se usa después en
`P11`, `P12` y `P13`; el identificador viaja en la variable `idReserva` de la colección.

### Con Postman

1. Importar la colección y el entorno de la carpeta `postman/`.
2. Seleccionar el entorno **STAYFLOW - local**.
3. Abrir la colección, pulsar **Run** y ejecutar las quince peticiones.

### Con Newman

```bash
npx newman run postman/stayflow_api.postman_collection.json ^
  -e postman/stayflow_local.postman_environment.json
```

La última ejecución terminó con 15 de 15 peticiones y 36 de 36 pruebas aprobadas, sin
fallos, en 1.469 ms. El detalle de cada caso, con la petición, la respuesta y los
pantallazos, está en el informe `GA7-220501096-AA5-EV04.pdf`.

## Repositorio

El enlace del repositorio se consigna en el archivo `ENLACE_REPOSITORIO.txt` que acompaña la
entrega.
