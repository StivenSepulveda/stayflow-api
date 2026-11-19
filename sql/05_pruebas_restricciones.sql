-- =====================================================================
--  STAYFLOW - Pruebas de las restricciones de integridad
--  Evidencia GA6-220501096-AA2-EV02
--  Autor: Stiven Sepulveda Benavides - Ficha 3186606
--
--  Cada sentencia de este archivo DEBE ser rechazada por el motor.
--  Si alguna se ejecuta sin error, la restriccion correspondiente no
--  esta funcionando. Ejecute el archivo con:  mysql --force < 05_...sql
-- =====================================================================
USE stayflow;

-- RC-01 ck_reservas_fechas: la salida es anterior a la entrada
INSERT INTO reservas (id_usuario, id_habitacion, fecha_inicio, fecha_fin,
                      num_personas, total, id_estado_reserva)
VALUES (1, 1, '2027-02-10', '2027-02-08', 2, 300000, 1);

-- RC-02 ck_resenas_calificacion: calificacion fuera de 1 a 5
INSERT INTO resenas (id_usuario, id_habitacion, calificacion, comentario)
VALUES (1, 1, 8, 'Calificacion invalida');

-- RC-03 ck_habitaciones_precio: precio igual a cero
INSERT INTO habitaciones (id_hotel, numero, id_tipo_habitacion, capacidad,
                          precio_noche, id_estado_habitacion)
VALUES (1, '401', 2, 2, 0, 1);

-- RC-04 fk_reservas_usuario: usuario inexistente
INSERT INTO reservas (id_usuario, id_habitacion, fecha_inicio, fecha_fin,
                      num_personas, total, id_estado_reserva)
VALUES (99, 1, '2027-02-10', '2027-02-12', 2, 300000, 1);

-- RC-05 uq_usuarios_email: correo duplicado
INSERT INTO usuarios (id_tipo_documento, numero_documento, nombres, apellidos,
                      email, id_rol, contrasena)
VALUES (1, '1045678999', 'Pedro', 'Rojas', 'laura.martinez@correo.com', 1, 'hash');

-- RC-06 uq_habitaciones_hotel_numero: numero repetido en el mismo hotel
INSERT INTO habitaciones (id_hotel, numero, id_tipo_habitacion, capacidad,
                          precio_noche, id_estado_habitacion)
VALUES (1, '101', 2, 2, 160000, 1);

-- RC-07 ck_facturas_valores: total distinto de subtotal + IVA
INSERT INTO facturas (id_pago, subtotal, iva, total) VALUES (3, 300000, 57000, 400000);

-- RC-08 uq_facturas_pago: segunda factura para el mismo pago
INSERT INTO facturas (id_pago, subtotal, iva, total) VALUES (1, 100000, 19000, 119000);

-- RC-09 NOT NULL usuarios.email: usuario sin correo
INSERT INTO usuarios (id_tipo_documento, numero_documento, nombres, apellidos,
                      id_rol, contrasena)
VALUES (1, '1045679000', 'Sin', 'Correo', 1, 'hash');

-- RC-10 ck_usuarios_email: correo con formato invalido
INSERT INTO usuarios (id_tipo_documento, numero_documento, nombres, apellidos,
                      email, id_rol, contrasena)
VALUES (1, '1045679001', 'Correo', 'Malo', 'correo-sin-arroba', 1, 'hash');

-- RC-11 uq_pagos_referencia: referencia duplicada
INSERT INTO pagos (id_reserva, id_metodo_pago, id_estado_pago, total, referencia)
VALUES (3, 1, 2, 440000, 'TX-2026-0001');

-- RC-12 uq_check_in_reserva: segundo check-in de la misma reserva
INSERT INTO check_in (id_reserva, observaciones) VALUES (6, 'Check-in duplicado');

-- RC-13 fk_pagos_reserva: pago de una reserva inexistente
INSERT INTO pagos (id_reserva, id_metodo_pago, id_estado_pago, total)
VALUES (500, 1, 2, 100000);

-- RC-14 ck_rs_cantidad: cantidad de servicio igual a cero
INSERT INTO reserva_servicio (id_reserva, id_servicio, cantidad, precio_unitario)
VALUES (1, 2, 0, 18000);

-- RC-15 PRIMARY reserva_servicio: servicio repetido en la misma reserva
INSERT INTO reserva_servicio (id_reserva, id_servicio, cantidad, precio_unitario)
VALUES (1, 1, 1, 120000);

-- RC-16 Control positivo: insercion valida que se revierte
START TRANSACTION;
INSERT INTO reservas (id_usuario, id_habitacion, fecha_inicio, fecha_fin,
                      num_personas, total, id_estado_reserva)
VALUES (1, 2, '2027-03-01', '2027-03-04', 2, 450000, 1);
SELECT LAST_INSERT_ID() AS reserva_creada;
ROLLBACK;
