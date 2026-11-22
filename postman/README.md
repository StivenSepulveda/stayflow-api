# Pruebas de la API con Postman

Colección con la que se validó la API de STAYFLOW para la evidencia
**GA7-220501096-AA5-EV04**.

| Archivo | Contenido |
|---------|-----------|
| `stayflow_api.postman_collection.json` | Colección: 5 carpetas, 15 peticiones y 36 pruebas |
| `stayflow_local.postman_environment.json` | Entorno con la URL base |
| `ENDPOINT.txt` | Documentación de los nueve servicios |
| `transcripcion.json` | Respuestas reales de las 15 peticiones |
| `salida_api.txt` | Salida legible de la ejecución |
| `salida_newman.txt` | Resultado de Newman en consola |
| `resultado_newman.json` | Resultado de Newman en formato JSON |
| `reporte_newman.html` | Reporte visual de la ejecución |

## Ejecución

Con la API en marcha en `http://127.0.0.1:3000`:

```bash
npx newman run postman/stayflow_api.postman_collection.json ^
  -e postman/stayflow_local.postman_environment.json
```

En Postman: importar la colección y el entorno, seleccionar **STAYFLOW - local**, abrir la
colección y pulsar **Run**. El orden importa: la reserva creada en P08 se reutiliza en P11,
P12 y P13 mediante la variable `idReserva`.

Resultado esperado: 15 de 15 peticiones y 36 de 36 pruebas aprobadas.
