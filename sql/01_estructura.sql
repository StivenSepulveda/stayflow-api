-- =====================================================================
--  STAYFLOW - Sistema de reservas hoteleras
--  Evidencia GA6-220501096-AA2-EV02
--  Creacion de la estructura de la base de datos y aplicacion de restricciones
--  Autor: Stiven Sepulveda Benavides - Ficha 3186606
--  Motor: MySQL 8.0
-- =====================================================================

DROP DATABASE IF EXISTS stayflow;
CREATE DATABASE stayflow
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_spanish_ci;
USE stayflow;

-- ---------------------------------------------------------------------
-- 1. TABLAS CATALOGO
-- ---------------------------------------------------------------------
CREATE TABLE tipo_documento (
    id_tipo_documento  INT           NOT NULL AUTO_INCREMENT,
    nombre             VARCHAR(50)   NOT NULL,
    CONSTRAINT pk_tipo_documento PRIMARY KEY (id_tipo_documento),
    CONSTRAINT uq_tipo_documento_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE rol (
    id_rol   INT          NOT NULL AUTO_INCREMENT,
    nombre   VARCHAR(30)  NOT NULL,
    CONSTRAINT pk_rol PRIMARY KEY (id_rol),
    CONSTRAINT uq_rol_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE tipo_habitacion (
    id_tipo_habitacion  INT          NOT NULL AUTO_INCREMENT,
    nombre              VARCHAR(30)  NOT NULL,
    capacidad_max       TINYINT      NOT NULL,
    descripcion         TEXT         NULL,
    CONSTRAINT pk_tipo_habitacion PRIMARY KEY (id_tipo_habitacion),
    CONSTRAINT uq_tipo_habitacion_nombre UNIQUE (nombre),
    CONSTRAINT ck_tipo_habitacion_capacidad CHECK (capacidad_max BETWEEN 1 AND 10)
) ENGINE=InnoDB;

CREATE TABLE estado_habitacion (
    id_estado_habitacion  INT          NOT NULL AUTO_INCREMENT,
    nombre                VARCHAR(30)  NOT NULL,
    CONSTRAINT pk_estado_habitacion PRIMARY KEY (id_estado_habitacion),
    CONSTRAINT uq_estado_habitacion_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE estado_reserva (
    id_estado_reserva  INT          NOT NULL AUTO_INCREMENT,
    nombre             VARCHAR(30)  NOT NULL,
    CONSTRAINT pk_estado_reserva PRIMARY KEY (id_estado_reserva),
    CONSTRAINT uq_estado_reserva_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE metodo_pago (
    id_metodo_pago  INT          NOT NULL AUTO_INCREMENT,
    nombre          VARCHAR(50)  NOT NULL,
    CONSTRAINT pk_metodo_pago PRIMARY KEY (id_metodo_pago),
    CONSTRAINT uq_metodo_pago_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE estado_pago (
    id_estado_pago  INT          NOT NULL AUTO_INCREMENT,
    nombre          VARCHAR(30)  NOT NULL,
    CONSTRAINT pk_estado_pago PRIMARY KEY (id_estado_pago),
    CONSTRAINT uq_estado_pago_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. TABLAS MAESTRAS
-- ---------------------------------------------------------------------
CREATE TABLE hotel (
    id_hotel     INT           NOT NULL AUTO_INCREMENT,
    nombre       VARCHAR(100)  NOT NULL,
    direccion    VARCHAR(150)  NULL,
    ciudad       VARCHAR(80)   NOT NULL,
    categoria    TINYINT       NULL,
    telefono     VARCHAR(20)   NULL,
    email        VARCHAR(100)  NULL,
    descripcion  TEXT          NULL,
    estado       TINYINT       NOT NULL DEFAULT 1,
    CONSTRAINT pk_hotel PRIMARY KEY (id_hotel),
    CONSTRAINT ck_hotel_categoria CHECK (categoria BETWEEN 1 AND 5),
    CONSTRAINT ck_hotel_estado CHECK (estado IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE usuarios (
    id_usuario         INT           NOT NULL AUTO_INCREMENT,
    id_tipo_documento  INT           NOT NULL,
    numero_documento   VARCHAR(20)   NOT NULL,
    nombres            VARCHAR(100)  NOT NULL,
    apellidos          VARCHAR(100)  NOT NULL,
    email              VARCHAR(100)  NOT NULL,
    telefono           VARCHAR(20)   NULL,
    id_rol             INT           NOT NULL,
    contrasena         VARCHAR(255)  NOT NULL,
    fecha_registro     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado             TINYINT       NOT NULL DEFAULT 1,
    CONSTRAINT pk_usuarios PRIMARY KEY (id_usuario),
    CONSTRAINT uq_usuarios_documento UNIQUE (numero_documento),
    CONSTRAINT uq_usuarios_email UNIQUE (email),
    CONSTRAINT fk_usuarios_tipo_documento FOREIGN KEY (id_tipo_documento)
        REFERENCES tipo_documento (id_tipo_documento)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (id_rol)
        REFERENCES rol (id_rol)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_usuarios_email CHECK (email LIKE '%@%.%'),
    CONSTRAINT ck_usuarios_estado CHECK (estado IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE habitaciones (
    id_habitacion         INT          NOT NULL AUTO_INCREMENT,
    id_hotel              INT          NOT NULL,
    numero                VARCHAR(10)  NOT NULL,
    id_tipo_habitacion    INT          NOT NULL,
    piso                  TINYINT      NULL,
    capacidad             TINYINT      NOT NULL,
    precio_noche          DECIMAL(10,2) NOT NULL,
    id_estado_habitacion  INT          NOT NULL,
    descripcion           TEXT         NULL,
    CONSTRAINT pk_habitaciones PRIMARY KEY (id_habitacion),
    CONSTRAINT uq_habitaciones_hotel_numero UNIQUE (id_hotel, numero),
    CONSTRAINT fk_habitaciones_hotel FOREIGN KEY (id_hotel)
        REFERENCES hotel (id_hotel)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_habitaciones_tipo FOREIGN KEY (id_tipo_habitacion)
        REFERENCES tipo_habitacion (id_tipo_habitacion)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_habitaciones_estado FOREIGN KEY (id_estado_habitacion)
        REFERENCES estado_habitacion (id_estado_habitacion)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_habitaciones_precio CHECK (precio_noche > 0),
    CONSTRAINT ck_habitaciones_capacidad CHECK (capacidad BETWEEN 1 AND 10)
) ENGINE=InnoDB;

CREATE TABLE servicio_extra (
    id_servicio  INT           NOT NULL AUTO_INCREMENT,
    nombre       VARCHAR(100)  NOT NULL,
    descripcion  TEXT          NULL,
    precio       DECIMAL(10,2) NOT NULL,
    estado       TINYINT       NOT NULL DEFAULT 1,
    CONSTRAINT pk_servicio_extra PRIMARY KEY (id_servicio),
    CONSTRAINT ck_servicio_precio CHECK (precio >= 0),
    CONSTRAINT ck_servicio_estado CHECK (estado IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. TABLAS TRANSACCIONALES
-- ---------------------------------------------------------------------
CREATE TABLE reservas (
    id_reserva          INT           NOT NULL AUTO_INCREMENT,
    id_usuario          INT           NOT NULL,
    id_habitacion       INT           NOT NULL,
    fecha_inicio        DATE          NOT NULL,
    fecha_fin           DATE          NOT NULL,
    num_personas        TINYINT       NOT NULL DEFAULT 1,
    total               DECIMAL(12,2) NOT NULL DEFAULT 0,
    id_estado_reserva   INT           NOT NULL,
    fecha_creacion      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_reservas PRIMARY KEY (id_reserva),
    CONSTRAINT fk_reservas_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios (id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_reservas_habitacion FOREIGN KEY (id_habitacion)
        REFERENCES habitaciones (id_habitacion)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_reservas_estado FOREIGN KEY (id_estado_reserva)
        REFERENCES estado_reserva (id_estado_reserva)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_reservas_fechas CHECK (fecha_fin > fecha_inicio),
    CONSTRAINT ck_reservas_personas CHECK (num_personas BETWEEN 1 AND 10),
    CONSTRAINT ck_reservas_total CHECK (total >= 0)
) ENGINE=InnoDB;

CREATE TABLE pagos (
    id_pago          INT           NOT NULL AUTO_INCREMENT,
    id_reserva       INT           NOT NULL,
    id_metodo_pago   INT           NOT NULL,
    id_estado_pago   INT           NOT NULL,
    total            DECIMAL(10,2) NOT NULL,
    referencia       VARCHAR(50)   NULL,
    fecha_pago       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_pagos PRIMARY KEY (id_pago),
    CONSTRAINT uq_pagos_referencia UNIQUE (referencia),
    CONSTRAINT fk_pagos_reserva FOREIGN KEY (id_reserva)
        REFERENCES reservas (id_reserva)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_pagos_metodo FOREIGN KEY (id_metodo_pago)
        REFERENCES metodo_pago (id_metodo_pago)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pagos_estado FOREIGN KEY (id_estado_pago)
        REFERENCES estado_pago (id_estado_pago)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_pagos_total CHECK (total > 0)
) ENGINE=InnoDB;

CREATE TABLE facturas (
    id_factura     INT           NOT NULL AUTO_INCREMENT,
    id_pago        INT           NOT NULL,
    fecha_emision  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal       DECIMAL(10,2) NOT NULL,
    iva            DECIMAL(10,2) NOT NULL,
    total          DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_facturas PRIMARY KEY (id_factura),
    CONSTRAINT uq_facturas_pago UNIQUE (id_pago),
    CONSTRAINT fk_facturas_pago FOREIGN KEY (id_pago)
        REFERENCES pagos (id_pago)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT ck_facturas_valores CHECK (subtotal >= 0 AND iva >= 0 AND total = subtotal + iva)
) ENGINE=InnoDB;

CREATE TABLE reserva_servicio (
    id_reserva       INT           NOT NULL,
    id_servicio      INT           NOT NULL,
    cantidad         TINYINT       NOT NULL DEFAULT 1,
    precio_unitario  DECIMAL(10,2) NOT NULL,
    fecha            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_reserva_servicio PRIMARY KEY (id_reserva, id_servicio),
    CONSTRAINT fk_rs_reserva FOREIGN KEY (id_reserva)
        REFERENCES reservas (id_reserva)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_rs_servicio FOREIGN KEY (id_servicio)
        REFERENCES servicio_extra (id_servicio)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT ck_rs_cantidad CHECK (cantidad > 0),
    CONSTRAINT ck_rs_precio CHECK (precio_unitario >= 0)
) ENGINE=InnoDB;

CREATE TABLE check_in (
    id_check_in    INT       NOT NULL AUTO_INCREMENT,
    id_reserva     INT       NOT NULL,
    fecha          DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones  TEXT      NULL,
    CONSTRAINT pk_check_in PRIMARY KEY (id_check_in),
    CONSTRAINT uq_check_in_reserva UNIQUE (id_reserva),
    CONSTRAINT fk_checkin_reserva FOREIGN KEY (id_reserva)
        REFERENCES reservas (id_reserva)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE check_out (
    id_check_out   INT       NOT NULL AUTO_INCREMENT,
    id_reserva     INT       NOT NULL,
    fecha          DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones  TEXT      NULL,
    CONSTRAINT pk_check_out PRIMARY KEY (id_check_out),
    CONSTRAINT uq_check_out_reserva UNIQUE (id_reserva),
    CONSTRAINT fk_checkout_reserva FOREIGN KEY (id_reserva)
        REFERENCES reservas (id_reserva)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE resenas (
    id_resena      INT       NOT NULL AUTO_INCREMENT,
    id_usuario     INT       NOT NULL,
    id_habitacion  INT       NOT NULL,
    calificacion   TINYINT   NOT NULL,
    comentario     TEXT      NULL,
    fecha          DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado         TINYINT   NOT NULL DEFAULT 1,
    CONSTRAINT pk_resenas PRIMARY KEY (id_resena),
    CONSTRAINT fk_resenas_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios (id_usuario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_resenas_habitacion FOREIGN KEY (id_habitacion)
        REFERENCES habitaciones (id_habitacion)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT ck_resenas_calificacion CHECK (calificacion BETWEEN 1 AND 5),
    CONSTRAINT ck_resenas_estado CHECK (estado IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. INDICES PARA CONSULTAS FRECUENTES
-- ---------------------------------------------------------------------
CREATE INDEX idx_habitaciones_hotel      ON habitaciones (id_hotel, id_estado_habitacion);
CREATE INDEX idx_reservas_fechas         ON reservas (fecha_inicio, fecha_fin);
CREATE INDEX idx_reservas_usuario        ON reservas (id_usuario);
CREATE INDEX idx_reservas_habitacion     ON reservas (id_habitacion);
CREATE INDEX idx_pagos_reserva           ON pagos (id_reserva, id_estado_pago);
CREATE INDEX idx_resenas_habitacion      ON resenas (id_habitacion, estado);
CREATE INDEX idx_usuarios_rol            ON usuarios (id_rol, estado);
