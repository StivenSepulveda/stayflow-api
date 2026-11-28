-- =====================================================================
--  STAYFLOW - Migracion a tarifa semanal
--  Agrega el precio por semana y el precio por dia extra a las
--  habitaciones, la imagen de portada de cada hotel y el usuario demo
--  que usan las reservas de la web.
--
--  Ejecutar UNA sola vez, despues de 01_estructura.sql y
--  02_datos_maestros.sql, con un usuario que pueda alterar la base.
--  Autor: Stiven Sepulveda Benavides - Ficha 3186606
-- =====================================================================

USE stayflow;

-- ---------------------------------------------------------------------
-- 1. Tarifas semanales de las habitaciones
-- ---------------------------------------------------------------------
ALTER TABLE habitaciones
    ADD COLUMN precio_semana DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER precio_noche,
    ADD COLUMN precio_dia_extra DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER precio_semana;

-- Valor inicial: la tarifa que ya tenia la habitacion pasa a ser la
-- tarifa semanal, y el dia extra se estima en 14 % de esa base.
UPDATE habitaciones
   SET precio_semana = precio_noche,
       precio_dia_extra = ROUND(precio_noche * 0.14 / 1000) * 1000;

-- Hotel Plaza Central: valores definidos para la demostracion.
-- Habitaciones dobles (2 personas): $150.000 por semana + $20.000 por dia.
UPDATE habitaciones
   SET precio_semana = 150000.00, precio_dia_extra = 20000.00
 WHERE id_hotel = 1 AND numero IN ('101', '102');

-- Habitaciones familiares y suite (4 personas): $280.000 + $30.000.
UPDATE habitaciones
   SET precio_semana = 280000.00, precio_dia_extra = 30000.00
 WHERE id_hotel = 1 AND numero IN ('201', '301');

-- ---------------------------------------------------------------------
-- 2. Imagen de portada de cada hotel
-- ---------------------------------------------------------------------
ALTER TABLE hotel
    ADD COLUMN imagen VARCHAR(300) NULL AFTER descripcion;

UPDATE hotel SET imagen = 'imgs/hoteles/plaza-central.jpg' WHERE id_hotel = 1;
UPDATE hotel SET imagen = 'imgs/hoteles/vista-urbana.jpg'  WHERE id_hotel = 2;
UPDATE hotel SET imagen = 'imgs/hoteles/costa-azul.jpg'    WHERE id_hotel = 3;

-- ---------------------------------------------------------------------
-- 3. Usuario demo de la web (login simulado)
-- ---------------------------------------------------------------------
-- La web usa el identificador 7 para asociar las reservas del cliente.
-- El hash corresponde a una contrasena de demostracion con bcrypt.
INSERT INTO usuarios
    (id_usuario, id_tipo_documento, numero_documento, nombres, apellidos,
     email, telefono, id_rol, contrasena)
VALUES
    (7, 1, '1045678907', 'Juan', 'Perez', 'juan.perez@correo.com',
     '3007778899', 1,
     '$2b$12$Q9Yh3n0Jm5Xz8Kp1sV7uWe4rTg6Lb2Cd5Ef8Gh1Ij3Kl6Mn9Op2Q');

-- ---------------------------------------------------------------------
-- 4. Nombres legibles de los servicios
-- ---------------------------------------------------------------------
UPDATE servicio_extra SET nombre = 'Lavandería' WHERE nombre = 'Lavanderia';
UPDATE servicio_extra SET nombre = 'Servicio a la habitación' WHERE nombre = 'Room Service';

-- ---------------------------------------------------------------------
-- 5. Acentos en los catalogos y en el usuario demo
-- ---------------------------------------------------------------------
UPDATE usuarios SET apellidos = 'Pérez' WHERE id_usuario = 7;
UPDATE metodo_pago SET nombre = 'Tarjeta débito'  WHERE nombre = 'Tarjeta debito';
UPDATE metodo_pago SET nombre = 'Tarjeta crédito' WHERE nombre = 'Tarjeta credito';

-- ---------------------------------------------------------------------
-- 6. Estado de demostracion
-- ---------------------------------------------------------------------
-- La habitacion 102 queda ocupada para mostrar en la web una opcion no
-- seleccionable junto a la 101, que si esta disponible.
UPDATE habitaciones
   SET id_estado_habitacion = 2
 WHERE id_hotel = 1 AND numero = '102';
