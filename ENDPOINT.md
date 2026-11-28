# STAYFLOW — Documento de endpoints

API REST del sistema de reservas hoteleras **STAYFLOW**, proyecto formativo de SYFT Solutions
para la ficha 3186606 del SENA.

- **Evidencia:** GA7-220501096-AA5-EV04 — Testing de la API con Postman
- **Aprendiz:** Stiven Sepúlveda Benavides
- **Fecha:** Noviembre de 2026
- **URL base:** `http://127.0.0.1:3000/api/v1`

## 1. Información general

| Aspecto | Valor |
|---------|-------|
| Formato | JSON (UTF-8) |
| Autenticación | No requiere token en esta versión |
| CORS | Habilitado para el front-end del proyecto |
| Versión | 1 |
| Servidor | Node.js 22 + Express 4 |
| Base de datos | MySQL 8.0 (base `stayflow`) |

Todas las respuestas usan el mismo sobre (*envelope*).

Éxito:

```json
{
  "ok": true,
  "datos": { },
  "meta": { "total": 0 }
}
```

`meta` solo aparece en los listados. Error:

```json
{
  "ok": false,
  "error": {
    "codigo": 400,
    "mensaje": "Mensaje en español.",
    "detalles": { }
  }
}
```

Códigos usados: `200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`,
`409 Conflict` y `500 Internal Server Error`.

## 2. Resumen de endpoints

| N.º | Método | Ruta | Descripción |
|-----|--------|------|-------------|
| 1 | GET | `/salud` | Estado del servicio y de MySQL |
| 2 | GET | `/hoteles` | Listado de hoteles activos |
| 3 | GET | `/hoteles/:id` | Hotel con sus habitaciones |
| 4 | GET | `/reservas` | Listado de reservas con filtros |
| 5 | GET | `/reservas/estados` | Estados permitidos de una reserva |
| 6 | GET | `/reservas/:id` | Detalle de una reserva |
| 7 | POST | `/reservas` | Crear una reserva |
| 8 | PUT | `/reservas/:id` | Actualizar fechas y personas |
| 9 | DELETE | `/reservas/:id` | Cancelar (borrado lógico) |

## 3. Detalle de cada endpoint

### 3.1. GET `/salud`

Comprueba que la API responde y que la base de datos está disponible. Se usa como
verificación inicial del servicio.

- **Parámetros:** ninguno.
- **Respuesta 200:**

```json
{
  "ok": true,
  "datos": {
    "estado": "activo",
    "base": { "version": "8.0.40", "base": "stayflow" }
  }
}
```

- **Errores:** `500` si la base no responde.

```bash
curl http://127.0.0.1:3000/api/v1/salud
```

### 3.2. GET `/hoteles`

Devuelve los hoteles activos con sus datos principales.

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `ciudad` | texto | Filtra por ciudad |
| `categoria` | entero | Filtra por categoría (1 a 5) |

Ambos son opcionales. **Respuesta 200:**

```json
{
  "ok": true,
  "datos": [
    {
      "id_hotel": 3,
      "nombre": "Hotel Costa Azul",
      "direccion": "Bocagrande Cra 1 # 5-20",
      "ciudad": "Cartagena",
      "categoria": 5,
      "telefono": "6056554321",
      "email": "info@costaazul.com",
      "descripcion": "Hotel boutique frente al mar...",
      "estado": 1
    }
  ],
  "meta": { "total": 3 }
}
```

- **Errores:** `500` si falla la consulta.

```bash
curl http://127.0.0.1:3000/api/v1/hoteles
curl "http://127.0.0.1:3000/api/v1/hoteles?ciudad=Cartagena&categoria=5"
```

### 3.3. GET `/hoteles/:id`

Devuelve un hotel y el listado de sus habitaciones.

- **Parámetro de ruta:** `id` (entero, obligatorio).
- **Respuesta 200:**

```json
{
  "ok": true,
  "datos": {
    "id_hotel": 2,
    "nombre": "Hotel Vista Urbana",
    "...": "datos del hotel",
    "habitaciones": [
      {
        "id_habitacion": 6,
        "numero": "102",
        "capacidad": 2,
        "precio_noche": "130000.00",
        "estado": "Disponible"
      }
    ]
  }
}
```

- **Errores:** `404` — `No existe el hotel <id>.`

```bash
curl http://127.0.0.1:3000/api/v1/hoteles/2
```

### 3.4. GET `/reservas`

Lista las reservas ordenadas por fecha de inicio descendente.

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `estado` | texto | Pendiente, Confirmada, Cancelada o Finalizada |
| `idHotel` | entero | Filtra por hotel |
| `limite` | entero | Cantidad máxima de registros (por defecto 50) |

Todos son opcionales. **Respuesta 200:**

```json
{
  "ok": true,
  "datos": [
    {
      "id_reserva": 18,
      "cliente": "Jorge Pérez",
      "hotel": "Hotel Vista Urbana",
      "habitacion": "102",
      "fecha_inicio": "2027-02-02",
      "fecha_fin": "2027-02-06",
      "noches": 4,
      "total": "520000.00",
      "estado": "Cancelada"
    }
  ],
  "meta": { "total": 18 }
}
```

- **Errores:** `500` si falla la consulta.

```bash
curl "http://127.0.0.1:3000/api/v1/reservas?limite=3"
curl "http://127.0.0.1:3000/api/v1/reservas?estado=Cancelada"
curl "http://127.0.0.1:3000/api/v1/reservas?idHotel=2&limite=10"
```

### 3.5. GET `/reservas/estados`

Entrega la lista de estados válidos para el front-end.

- **Parámetros:** ninguno.
- **Respuesta 200:**

```json
{
  "ok": true,
  "datos": ["Pendiente", "Confirmada", "Cancelada", "Finalizada"]
}
```

```bash
curl http://127.0.0.1:3000/api/v1/reservas/estados
```

### 3.6. GET `/reservas/:id`

Devuelve el detalle completo de una reserva.

- **Parámetro de ruta:** `id` (entero, obligatorio).
- **Respuesta 200:**

```json
{
  "ok": true,
  "datos": {
    "id_reserva": 1,
    "cliente": "Jorge Pérez",
    "email": "jorge.perez@correo.com",
    "hotel": "Hotel Vista Urbana",
    "habitacion": "102",
    "fecha_inicio": "2026-12-01",
    "fecha_fin": "2026-12-06",
    "noches": 5,
    "num_personas": 2,
    "total": "750000.00",
    "estado": "Pendiente"
  }
}
```

- **Errores:** `404` — `No existe la reserva <id>.`

```bash
curl http://127.0.0.1:3000/api/v1/reservas/1
```

### 3.7. POST `/reservas`

Crea una reserva y su pago pendiente dentro de una transacción.

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `idUsuario` | entero | Sí | Cliente que reserva |
| `idHabitacion` | entero | Sí | Habitación reservada |
| `fechaInicio` | fecha | Sí | Formato `AAAA-MM-DD` |
| `fechaFin` | fecha | Sí | Posterior a `fechaInicio` |
| `numPersonas` | entero | No | Por defecto 1; máximo, la capacidad |
| `idMetodoPago` | entero | No | Por defecto 1 |

Reglas de negocio:

- `fechaFin` debe ser posterior a `fechaInicio`.
- `numPersonas` debe estar entre 1 y la capacidad de la habitación.
- La habitación no debe estar ocupada en ese rango.
- `noches = fechaFin - fechaInicio`; `total = noches × precio_noche`.

**Respuesta 201:**

```json
{
  "ok": true,
  "datos": {
    "id_reserva": 13,
    "cliente": "Jorge Pérez",
    "hotel": "Hotel Vista Urbana",
    "habitacion": "102",
    "fecha_inicio": "2027-02-01",
    "fecha_fin": "2027-02-04",
    "noches": 3,
    "num_personas": 2,
    "total": "390000.00",
    "estado": "Pendiente"
  }
}
```

**Errores:**

| Código | Mensaje |
|--------|---------|
| 400 | `Faltan campos obligatorios.` (detalles.faltantes) |
| 400 | `Las fechas deben tener el formato AAAA-MM-DD.` |
| 400 | `La fecha de salida debe ser posterior a la de entrada.` |
| 400 | `La habitación admite entre 1 y 2 personas.` |
| 404 | `No existe la habitación <id>.` |
| 409 | `La habitación ya está reservada en ese rango de fechas.` |

```bash
curl -X POST http://127.0.0.1:3000/api/v1/reservas ^
  -H "Content-Type: application/json" ^
  -d "{\"idUsuario\":4,\"idHabitacion\":6,\"fechaInicio\":\"2027-02-01\",\"fechaFin\":\"2027-02-04\",\"numPersonas\":2,\"idMetodoPago\":2}"
```

### 3.8. PUT `/reservas/:id`

Actualiza las fechas y el número de personas de una reserva que no esté cancelada ni
finalizada. Recalcula noches y total.

- **Parámetro de ruta:** `id` (entero, obligatorio).
- **Cuerpo (todos opcionales):**

```json
{
  "fechaInicio": "2027-02-02",
  "fechaFin": "2027-02-06",
  "numPersonas": 2
}
```

- **Respuesta 200:** la reserva actualizada con noches y total recalculados.
- **Errores:**

| Código | Mensaje |
|--------|---------|
| 400 | Validaciones de fechas, capacidad o disponibilidad |
| 404 | `No existe la reserva <id>.` |
| 409 | `No se puede modificar una reserva cerrada.` |

```bash
curl -X PUT http://127.0.0.1:3000/api/v1/reservas/13 ^
  -H "Content-Type: application/json" ^
  -d "{\"fechaInicio\":\"2027-02-02\",\"fechaFin\":\"2027-02-06\",\"numPersonas\":2}"
```

### 3.9. DELETE `/reservas/:id`

Cancela una reserva sin borrar el registro (borrado lógico). Conserva el historial y el
pago asociado.

- **Parámetro de ruta:** `id` (entero, obligatorio).
- **Respuesta 200:** la reserva con estado `Cancelada`.
- **Errores:**

| Código | Mensaje |
|--------|---------|
| 404 | `No existe la reserva <id>.` |
| 409 | `La reserva ya estaba cancelada.` |

```bash
curl -X DELETE http://127.0.0.1:3000/api/v1/reservas/13
```

## 4. Pruebas automatizadas

La colección de Postman contiene **15 peticiones** y **36 pruebas** (*assertions*) agrupadas
en cinco carpetas:

| Carpeta | Peticiones |
|---------|------------|
| 01 Salud del servicio | P01 |
| 02 Hoteles | P02 – P04 |
| 03 Reservas: consultas | P05 – P07 |
| 04 Reservas: escritura | P08 – P13 |
| 05 Filtros y errores | P14 – P15 |

Variables de la colección:

- `baseUrl`: `http://127.0.0.1:3000/api/v1`
- `idReserva`: se llena automáticamente al ejecutar P08.

Ejecución desde Postman:

1. Importar `stayflow_api.postman_collection.json`.
2. Importar `stayflow_local.postman_environment.json`.
3. Seleccionar el entorno **STAYFLOW - local**.
4. Abrir la colección y pulsar **Run**.
5. Verificar 15/15 peticiones y 36/36 pruebas aprobadas.

Ejecución desde la línea de comandos (Newman):

```bash
npx newman run postman/stayflow_api.postman_collection.json ^
  -e postman/stayflow_local.postman_environment.json
```

Resultado de la última ejecución: **15 peticiones, 36 pruebas, 0 fallidas, 1.469 ms**
(promedio 13 ms por respuesta).

## 5. Estructura de la base de datos utilizada

Tablas principales: `hotel`, `habitaciones`, `tipo_habitacion`, `estado_habitacion`,
`usuarios`, `rol`, `tipo_documento`, `reservas`, `estado_reserva`, `reserva_servicio`,
`servicio_extra`, `pagos`, `metodo_pago`, `estado_pago`, `facturas`, `resenas`, `check_in`
y `check_out`.

Vista: `vw_reservas_detalle` (une reserva, cliente, hotel y habitación).

| Script | Contenido |
|--------|-----------|
| `sql/01_estructura.sql` | Estructura y restricciones |
| `sql/02_datos_maestros.sql` | Catálogos y hoteles |
| `sql/03_datos_transaccionales.sql` | Datos de prueba |
| `sql/04_consultas.sql` | Consultas del proyecto |
| `sql/05_pruebas_restricciones.sql` | Pruebas de integridad |
| `sql/06_migracion_semanal.sql` | Tarifas semanales, imágenes y usuario demo |

## 6. Repositorio

<https://github.com/StivenSepulveda/stayflow-api>

El repositorio contiene la API en la raíz, el front-end en `web/`, los scripts de la base en
`sql/` y la colección de Postman en `postman/`.
