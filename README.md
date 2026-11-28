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
- Ejecutar `sql/06_migracion_semanal.sql` después de los datos maestros: agrega las
  tarifas semanales, la imagen de cada hotel y el usuario demo de la web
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
| GET | `/api/v1/hoteles/completo` | Hoteles con sus habitaciones (panel administrativo) |
| GET | `/api/v1/hoteles/:id` | Hotel con sus habitaciones y tarifas |
| GET | `/api/v1/hoteles/:id/resenas` | Reseñas activas de las habitaciones del hotel |
| POST | `/api/v1/hoteles/:id/resenas` | Registra una reseña del hotel |
| DELETE | `/api/v1/resenas/:id` | Elimina lógicamente una reseña |
| GET | `/api/v1/servicios` | Catálogo de servicios adicionales activos |
| GET | `/api/v1/reservas` | Lista reservas (filtros `estado`, `idHotel`, `limite`) |
| GET | `/api/v1/reservas/estados` | Estados posibles de una reserva |
| GET | `/api/v1/reservas/consumos` | Servicios consumidos por las reservas |
| GET | `/api/v1/reservas/:id` | Detalle de una reserva |
| GET | `/api/v1/reservas/:id/recibo` | Recibo con servicios, pago y factura |
| POST | `/api/v1/reservas` | Crea reserva y pago pendiente en una transacción |
| POST | `/api/v1/reservas/cotizar` | Cotiza una estancia con tarifa semanal y servicios |
| POST | `/api/v1/reservas/semanal` | Crea la reserva semanal, el pago y la factura |
| PATCH | `/api/v1/reservas/:id/estado` | Cambia el estado de una reserva |
| PUT | `/api/v1/reservas/:id` | Actualiza fechas y número de personas |
| DELETE | `/api/v1/reservas/:id` | Cancela la reserva (borrado lógico) |
| GET | `/api/v1/pagos` | Pagos registrados con cliente y hotel |
| GET | `/api/v1/clientes` | Clientes con número de reservas y valor reservado |
| POST | `/api/v1/usuarios` | Registra un cliente desde el modal de la web |

### Tarifa semanal

`POST /api/v1/reservas/cotizar` recibe `idHabitacion`, `fechaInicio`, `fechaFin`,
`numPersonas` y un arreglo opcional `servicios` con identificadores. Devuelve el desglose:

- Menos de siete días: `precio_semana × días / 7`, redondeado a mil pesos.
- Siete días o más: `semanas × precio_semana + días_extra × precio_dia_extra`.
- Al alojamiento se suman los servicios adicionales seleccionados.

`POST /api/v1/reservas/semanal` repite la validación, guarda la reserva, sus servicios,
el pago completado y la factura con IVA en una sola transacción.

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
clásico y Bootstrap 5.3.3. No requiere compilación, pero sí la API en ejecución. Sírvala
con un servidor estático, por ejemplo `python -m http.server 8080`, y abra
`http://127.0.0.1:8080`.

```
web/
  index.html          portada con galería y hoteles destacados
  login.html          inicio de sesión para el panel administrativo
  user/               buscador, detalle del hotel, pago y recibo
  admin/              panel administrativo con seis secciones
  css/                base, componentes, login, user y admin
  js/                 API, formato, validación, componentes, sesión y pantallas
  imgs/               logotipo e imágenes de los hoteles
```

Los scripts se cargan en un orden fijo: `formato.js`, `validacion.js`, `datos.js`,
`componentes.js`, `app.js` y el archivo propio de cada pantalla. El objeto global `SYFT`
agrupa los módulos y evita el uso de variables sueltas.

`js/datos.js` concentra las llamadas a `http://127.0.0.1:3000/api/v1`, el cálculo de la
tarifa semanal y la cotización temporal que viaja del detalle al pago. La portada y el
buscador se alimentan de la API; el inicio de sesión es simulado y se resuelve en un modal
que no cambia de página. El panel administrativo consulta los hoteles con sus habitaciones,
las reservas, los pagos, los clientes y los consumos.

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

La colección conserva las quince peticiones de la evidencia GA7-AA5-EV04. Los endpoints
nuevos (cotización semanal, recibo, reseñas, pagos, clientes y usuarios) se probaron con
`curl` y desde la web; no se agregaron a la colección para no alterar el informe ya
entregado.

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
