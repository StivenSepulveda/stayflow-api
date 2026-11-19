-- =====================================================================
--  STAYFLOW - Consultas de negocio
--  Evidencia GA6-220501096-AA2-EV03
--  Autor: Stiven Sepulveda Benavides - Ficha 3186606
-- =====================================================================
USE stayflow;

-- ---------------------------------------------------------------------
-- C01. Listado de hoteles disponibles ordenado por categoria
-- ---------------------------------------------------------------------
SELECT id_hotel, nombre, ciudad, categoria, telefono
FROM hotel
WHERE estado = 1
ORDER BY categoria DESC, nombre ASC;

-- ---------------------------------------------------------------------
-- C02. Habitaciones con el nombre del hotel y su tipo (JOIN triple)
-- ---------------------------------------------------------------------
SELECT h.nombre            AS hotel,
       hb.numero           AS habitacion,
       th.nombre           AS tipo,
       hb.capacidad,
       hb.precio_noche,
       eh.nombre           AS estado
FROM habitaciones hb
     INNER JOIN hotel h             ON h.id_hotel = hb.id_hotel
     INNER JOIN tipo_habitacion th  ON th.id_tipo_habitacion = hb.id_tipo_habitacion
     INNER JOIN estado_habitacion eh ON eh.id_estado_habitacion = hb.id_estado_habitacion
ORDER BY h.nombre, hb.numero;

-- ---------------------------------------------------------------------
-- C03. Reservas con cliente, hotel y habitacion
-- ---------------------------------------------------------------------
SELECT r.id_reserva,
       CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
       h.nombre                            AS hotel,
       hb.numero                           AS habitacion,
       r.fecha_inicio,
       r.fecha_fin,
       DATEDIFF(r.fecha_fin, r.fecha_inicio) AS noches,
       r.total,
       er.nombre                           AS estado
FROM reservas r
     INNER JOIN usuarios u       ON u.id_usuario = r.id_usuario
     INNER JOIN habitaciones hb  ON hb.id_habitacion = r.id_habitacion
     INNER JOIN hotel h          ON h.id_hotel = hb.id_hotel
     INNER JOIN estado_reserva er ON er.id_estado_reserva = r.id_estado_reserva
ORDER BY r.fecha_inicio;

-- ---------------------------------------------------------------------
-- C04. Habitaciones que nunca han sido reservadas (LEFT JOIN + IS NULL)
-- ---------------------------------------------------------------------
SELECT h.nombre AS hotel, hb.numero, hb.precio_noche
FROM habitaciones hb
     INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
     LEFT JOIN reservas r ON r.id_habitacion = hb.id_habitacion
WHERE r.id_reserva IS NULL
ORDER BY h.nombre, hb.numero;

-- ---------------------------------------------------------------------
-- C05. Ingresos por hotel: solo reservas confirmadas o finalizadas
-- ---------------------------------------------------------------------
SELECT h.nombre                                  AS hotel,
       COUNT(DISTINCT r.id_reserva)              AS reservas,
       SUM(r.total)                              AS ingreso_total,
       ROUND(AVG(r.total), 2)                    AS promedio_reserva
FROM hotel h
     INNER JOIN habitaciones hb ON hb.id_hotel = h.id_hotel
     INNER JOIN reservas r      ON r.id_habitacion = hb.id_habitacion
     INNER JOIN estado_reserva er ON er.id_estado_reserva = r.id_estado_reserva
WHERE er.nombre IN ('Confirmada', 'Finalizada')
GROUP BY h.id_hotel, h.nombre
ORDER BY ingreso_total DESC;

-- ---------------------------------------------------------------------
-- C06. Hoteles con mas de dos reservas registradas (GROUP BY + HAVING)
-- ---------------------------------------------------------------------
SELECT h.nombre AS hotel, COUNT(*) AS total_reservas
FROM hotel h
     INNER JOIN habitaciones hb ON hb.id_hotel = h.id_hotel
     INNER JOIN reservas r      ON r.id_habitacion = hb.id_habitacion
GROUP BY h.id_hotel, h.nombre
HAVING COUNT(*) > 2
ORDER BY total_reservas DESC;

-- ---------------------------------------------------------------------
-- C07. Ocupacion: noches vendidas por habitacion
-- ---------------------------------------------------------------------
SELECT h.nombre AS hotel,
       hb.numero,
       COUNT(r.id_reserva)                                AS veces_reservada,
       IFNULL(SUM(DATEDIFF(r.fecha_fin, r.fecha_inicio)), 0) AS noches_vendidas
FROM habitaciones hb
     INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
     LEFT JOIN reservas r ON r.id_habitacion = hb.id_habitacion
                          AND r.id_estado_reserva IN (2, 4)
GROUP BY h.nombre, hb.numero
ORDER BY noches_vendidas DESC, h.nombre, hb.numero;

-- ---------------------------------------------------------------------
-- C08. Habitaciones por encima del precio promedio (subconsulta)
-- ---------------------------------------------------------------------
SELECT h.nombre AS hotel, hb.numero, hb.precio_noche
FROM habitaciones hb
     INNER JOIN hotel h ON h.id_hotel = hb.id_hotel
WHERE hb.precio_noche > (SELECT AVG(precio_noche) FROM habitaciones)
ORDER BY hb.precio_noche DESC;

-- ---------------------------------------------------------------------
-- C09. Clientes que han reservado mas de una vez (subconsulta con IN)
-- ---------------------------------------------------------------------
SELECT u.id_usuario,
       CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
       u.email,
       (SELECT COUNT(*) FROM reservas r WHERE r.id_usuario = u.id_usuario) AS reservas
FROM usuarios u
WHERE u.id_usuario IN (
        SELECT r.id_usuario
        FROM reservas r
        GROUP BY r.id_usuario
        HAVING COUNT(*) > 1)
ORDER BY reservas DESC;

-- ---------------------------------------------------------------------
-- C10. Estado de cuenta de cada reserva: total, pagado y saldo
-- ---------------------------------------------------------------------
SELECT r.id_reserva,
       CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
       r.total                             AS valor_reserva,
       IFNULL(SUM(CASE WHEN ep.nombre = 'Completado' THEN p.total END), 0) AS pagado,
       r.total - IFNULL(SUM(CASE WHEN ep.nombre = 'Completado' THEN p.total END), 0) AS saldo
FROM reservas r
     INNER JOIN usuarios u ON u.id_usuario = r.id_usuario
     LEFT JOIN pagos p      ON p.id_reserva = r.id_reserva
     LEFT JOIN estado_pago ep ON ep.id_estado_pago = p.id_estado_pago
GROUP BY r.id_reserva, cliente, r.total
ORDER BY saldo DESC;

-- ---------------------------------------------------------------------
-- C11. Servicios mas vendidos y su aporte a los ingresos
-- ---------------------------------------------------------------------
SELECT se.nombre,
       SUM(rs.cantidad)                          AS unidades,
       SUM(rs.cantidad * rs.precio_unitario)     AS ingreso
FROM reserva_servicio rs
     INNER JOIN servicio_extra se ON se.id_servicio = rs.id_servicio
GROUP BY se.id_servicio, se.nombre
ORDER BY ingreso DESC;

-- ---------------------------------------------------------------------
-- C12. Promedio de calificacion por hotel
-- ---------------------------------------------------------------------
SELECT h.nombre                        AS hotel,
       ROUND(AVG(re.calificacion), 2)  AS promedio,
       COUNT(re.id_resena)             AS resenas
FROM hotel h
     INNER JOIN habitaciones hb ON hb.id_hotel = h.id_hotel
     INNER JOIN resenas re      ON re.id_habitacion = hb.id_habitacion
WHERE re.estado = 1
GROUP BY h.id_hotel, h.nombre
ORDER BY promedio DESC;

-- ---------------------------------------------------------------------
-- C13. Facturacion por metodo de pago
-- ---------------------------------------------------------------------
SELECT mp.nombre                         AS metodo,
       COUNT(f.id_factura)               AS facturas,
       SUM(f.subtotal)                   AS subtotal,
       SUM(f.iva)                        AS iva,
       SUM(f.total)                      AS total
FROM facturas f
     INNER JOIN pagos p        ON p.id_pago = f.id_pago
     INNER JOIN metodo_pago mp ON mp.id_metodo_pago = p.id_metodo_pago
GROUP BY mp.id_metodo_pago, mp.nombre
ORDER BY total DESC;

-- ---------------------------------------------------------------------
-- C14. Reservas cuya fecha de entrada esta en los proximos 30 dias
-- ---------------------------------------------------------------------
SELECT r.id_reserva,
       CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
       h.nombre                            AS hotel,
       hb.numero,
       r.fecha_inicio,
       DATEDIFF(r.fecha_inicio, CURDATE()) AS dias_faltantes
FROM reservas r
     INNER JOIN usuarios u      ON u.id_usuario = r.id_usuario
     INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
     INNER JOIN hotel h         ON h.id_hotel = hb.id_hotel
WHERE r.fecha_inicio BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  AND r.id_estado_reserva = 2
ORDER BY r.fecha_inicio;

-- ---------------------------------------------------------------------
-- C15. Disponibilidad: habitaciones libres en un rango de fechas
-- ---------------------------------------------------------------------
SET @entrada = '2026-12-01';
SET @salida  = '2026-12-05';

SELECT h.nombre AS hotel, hb.numero, th.nombre AS tipo, hb.precio_noche
FROM habitaciones hb
     INNER JOIN hotel h            ON h.id_hotel = hb.id_hotel
     INNER JOIN tipo_habitacion th ON th.id_tipo_habitacion = hb.id_tipo_habitacion
WHERE hb.id_estado_habitacion = 1
  AND hb.id_habitacion NOT IN (
        SELECT r.id_habitacion
        FROM reservas r
        WHERE r.id_estado_reserva IN (1, 2)
          AND r.fecha_inicio < @salida
          AND r.fecha_fin    > @entrada)
ORDER BY h.nombre, hb.numero;

-- ---------------------------------------------------------------------
-- C16. Vista con el resumen de reservas para el panel administrativo
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_reservas_detalle AS
SELECT r.id_reserva,
       CONCAT(u.nombres, ' ', u.apellidos) AS cliente,
       u.email,
       h.nombre                            AS hotel,
       hb.numero                           AS habitacion,
       r.fecha_inicio,
       r.fecha_fin,
       DATEDIFF(r.fecha_fin, r.fecha_inicio) AS noches,
       r.num_personas,
       r.total,
       er.nombre                           AS estado_reserva,
       IFNULL(SUM(f.total), 0)             AS facturado
FROM reservas r
     INNER JOIN usuarios u        ON u.id_usuario = r.id_usuario
     INNER JOIN habitaciones hb   ON hb.id_habitacion = r.id_habitacion
     INNER JOIN hotel h           ON h.id_hotel = hb.id_hotel
     INNER JOIN estado_reserva er ON er.id_estado_reserva = r.id_estado_reserva
     LEFT JOIN pagos p            ON p.id_reserva = r.id_reserva
     LEFT JOIN facturas f         ON f.id_pago = p.id_pago
GROUP BY r.id_reserva, cliente, u.email, h.nombre, hb.numero,
         r.fecha_inicio, r.fecha_fin, r.num_personas, r.total, er.nombre;

SELECT * FROM vw_reservas_detalle ORDER BY fecha_inicio;

-- ---------------------------------------------------------------------
-- C17. Procedimiento almacenado: calcular el total de una reserva
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_calcular_total_reserva;

DELIMITER //
CREATE PROCEDURE sp_calcular_total_reserva(IN p_id_reserva INT)
BEGIN
    DECLARE v_noches INT;
    DECLARE v_precio DECIMAL(10,2);
    DECLARE v_servicios DECIMAL(12,2);

    SELECT DATEDIFF(r.fecha_fin, r.fecha_inicio), hb.precio_noche
      INTO v_noches, v_precio
      FROM reservas r
           INNER JOIN habitaciones hb ON hb.id_habitacion = r.id_habitacion
     WHERE r.id_reserva = p_id_reserva;

    SELECT IFNULL(SUM(cantidad * precio_unitario), 0)
      INTO v_servicios
      FROM reserva_servicio
     WHERE id_reserva = p_id_reserva;

    SELECT p_id_reserva                              AS reserva,
           v_noches                                  AS noches,
           v_precio                                  AS precio_noche,
           v_noches * v_precio                       AS alojamiento,
           v_servicios                               AS servicios,
           v_noches * v_precio + v_servicios         AS total_calculado;
END //
DELIMITER ;

CALL sp_calcular_total_reserva(1);
CALL sp_calcular_total_reserva(7);

-- ---------------------------------------------------------------------
-- C18. Transaccion: registrar una reserva con su pago y su factura
-- ---------------------------------------------------------------------
START TRANSACTION;

INSERT INTO reservas (id_usuario, id_habitacion, fecha_inicio, fecha_fin,
                      num_personas, total, id_estado_reserva)
VALUES (4, 6, '2027-01-10', '2027-01-12', 2, 260000.00, 2);

SET @nueva_reserva = LAST_INSERT_ID();

INSERT INTO pagos (id_reserva, id_metodo_pago, id_estado_pago, total, referencia)
VALUES (@nueva_reserva, 2, 2, 260000.00, 'TX-2027-0100');

SET @nuevo_pago = LAST_INSERT_ID();

INSERT INTO facturas (id_pago, subtotal, iva, total)
VALUES (@nuevo_pago, 218487.39, 41512.61, 260000.00);

COMMIT;

SELECT * FROM vw_reservas_detalle WHERE id_reserva = @nueva_reserva;

-- ---------------------------------------------------------------------
-- C19. Rol con privilegios limitados para la aplicacion web
-- ---------------------------------------------------------------------
CREATE USER IF NOT EXISTS 'stayflow_app'@'localhost' IDENTIFIED BY 'Stayfl0w*2026';
GRANT SELECT, INSERT, UPDATE, DELETE ON stayflow.* TO 'stayflow_app'@'localhost';
FLUSH PRIVILEGES;

SHOW GRANTS FOR 'stayflow_app'@'localhost';
