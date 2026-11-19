-- =====================================================================
--  STAYFLOW - Datos maestros y de prueba
--  Evidencia GA6-220501096-AA2-EV03
-- =====================================================================
USE stayflow;

-- Catalogos ------------------------------------------------------------
INSERT INTO tipo_documento (nombre) VALUES
('CC'), ('CE'), ('PAS'), ('NIT');

INSERT INTO rol (nombre) VALUES
('cliente'), ('recepcionista'), ('administrador');

INSERT INTO tipo_habitacion (nombre, capacidad_max, descripcion) VALUES
('Individual', 1, 'Habitacion con cama sencilla, ideal para viajeros solos.'),
('Doble',      2, 'Habitacion con cama doble o dos camas sencillas.'),
('Familiar',   4, 'Habitacion amplia con dos camas y sofa cama.'),
('Suite',      4, 'Habitacion premium con sala, jacuzzi y vista.');

INSERT INTO estado_habitacion (nombre) VALUES
('Disponible'), ('Ocupada'), ('Mantenimiento');

INSERT INTO estado_reserva (nombre) VALUES
('Pendiente'), ('Confirmada'), ('Cancelada'), ('Finalizada');

INSERT INTO metodo_pago (nombre) VALUES
('Tarjeta debito'), ('Tarjeta credito'), ('Transferencia'), ('PSE');

INSERT INTO estado_pago (nombre) VALUES
('Pendiente'), ('Completado'), ('Fallido');

-- Hoteles -------------------------------------------------------------
INSERT INTO hotel (nombre, direccion, ciudad, categoria, telefono, email, descripcion, estado) VALUES
('Hotel Plaza Central', 'Calle 45 # 32-10', 'Barranquilla', 4, '6053456789', 'contacto@plazacentral.com',
 'Hotel moderno a 500 metros del centro historico, con restaurante y gimnasio.', 1),
('Hotel Vista Urbana', 'Carrera 53 # 79-20', 'Barranquilla', 3, '6053456790', 'reservas@vistaurbana.com',
 'Hotel ejecutivo con salas de reunion y parqueadero propio.', 1),
('Hotel Costa Azul', 'Bocagrande Cra 1 # 5-20', 'Cartagena', 5, '6056554321', 'info@costaazul.com',
 'Hotel boutique frente al mar con spa, piscina y servicio de playa.', 1);

-- Usuarios ------------------------------------------------------------
-- Las contrasenas se almacenan con hash bcrypt (coste 12).
INSERT INTO usuarios (id_tipo_documento, numero_documento, nombres, apellidos, email, telefono, id_rol, contrasena) VALUES
(1, '1045678901', 'Laura',  'Martinez', 'laura.martinez@correo.com',  '3001112233', 1, '$2b$12$Q9Yh3n0Jm5Xz8Kp1sV7uWe4rTg6Lb2Cd5Ef8Gh1Ij3Kl6Mn9Op2Q'),
(1, '1045678902', 'Carlos', 'Ramirez',  'carlos.ramirez@correo.com',  '3002223344', 1, '$2b$12$R0Zi4o1Kn6Ya9Lq2tW8vXf5sUh7Mc3De6Fg9Hi2Jk4Lm7No0Pq3R'),
(1, '1045678903', 'Andrea', 'Gomez',    'andrea.gomez@correo.com',    '3003334455', 1, '$2b$12$S1Aj5p2Lo7Zb0Mr3uX9wYg6tVi8Nd4Ef7Gh0Ik3Kl5Mn8Op1Qr4S'),
(1, '1045678904', 'Jorge',  'Perez',    'jorge.perez@correo.com',     '3004445566', 1, '$2b$12$T2Bk6q3Mp8Ac1Ns4vY0xZh7uWj9Oe5Fg8Hi1Jl4Lm6No9Pq2Rs5T'),
(1, '1045678905', 'Diana',  'Suarez',   'diana.suarez@correo.com',    '3005556677', 2, '$2b$12$U3Cl7r4Nq9Bd2Ot5wZ1yAi8vXk0Pf6Gh9Ij2Km5Mn7Op0Qr3St6U'),
(1, '1045678906', 'Mario',  'Lozano',   'mario.lozano@correo.com',    '3006667788', 3, '$2b$12$V4Dm8s5Or0Ce3Pu6xA2zBj9wYl1Qg7Hi0Jk3Ln6No8Pq1Rs4Tu7V');

-- Habitaciones --------------------------------------------------------
INSERT INTO habitaciones (id_hotel, numero, id_tipo_habitacion, piso, capacidad, precio_noche, id_estado_habitacion, descripcion) VALUES
(1, '101', 2, 1, 2, 150000.00, 1, 'Vista a la calle, aire acondicionado y TV 43".'),
(1, '102', 2, 1, 2, 150000.00, 1, 'Vista interna, escritorio de trabajo.'),
(1, '201', 3, 2, 4, 220000.00, 1, 'Dos ambientes, sofa cama y nevera.'),
(1, '301', 4, 3, 4, 280000.00, 1, 'Suite con jacuzzi y vista panoramica.'),
(2, '101', 1, 1, 1, 95000.00,  1, 'Habitacion sencilla con escritorio.'),
(2, '102', 2, 1, 2, 130000.00, 1, 'Cama doble y balcon.'),
(2, '201', 2, 2, 2, 140000.00, 1, 'Piso alto, silenciosa.'),
(2, '202', 3, 2, 4, 210000.00, 3, 'En mantenimiento preventivo.'),
(3, '101', 4, 1, 4, 420000.00, 1, 'Suite frente al mar con terraza.'),
(3, '102', 2, 1, 2, 250000.00, 1, 'Vista al mar, cama king.'),
(3, '201', 3, 2, 4, 340000.00, 1, 'Familiar con dos banos.'),
(3, '202', 1, 2, 1, 180000.00, 1, 'Sencilla con balcon lateral.');

-- Servicios adicionales -----------------------------------------------
INSERT INTO servicio_extra (nombre, descripcion, precio, estado) VALUES
('Spa',             'Sesion de masaje relajante de 60 minutos.', 120000.00, 1),
('Lavanderia',      'Lavado y planchado por prenda.',             18000.00, 1),
('Room Service',    'Servicio a la habitacion 24 horas.',         25000.00, 1),
('Parqueadero',     'Parqueadero cubierto por noche.',            30000.00, 1),
('Desayuno buffet', 'Desayuno tipo buffet para un huesped.',      35000.00, 1);
