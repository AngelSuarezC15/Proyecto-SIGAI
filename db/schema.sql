-- =====================================================
-- SIGAI
-- Base de datos: sigai_db
-- Gestor: MySQL 8.4 LTS
-- =====================================================

CREATE DATABASE IF NOT EXISTS sigai_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE sigai_db;

-- =====================================================
-- 1. TABLA: USUARIOS
-- Almacena las cuentas de acceso al sistema.
-- =====================================================

CREATE TABLE usuarios (
    id_usuario BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('ADMINISTRADOR', 'DOCENTE', 'ESTUDIANTE') NOT NULL,
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================
-- 2. TABLA: ESTUDIANTES
-- Información complementaria de los estudiantes.
-- =====================================================

CREATE TABLE estudiantes (
    id_estudiante BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario BIGINT UNSIGNED NOT NULL UNIQUE,
    codigo_estudiante VARCHAR(30) UNIQUE,
    curso VARCHAR(50),
    paralelo VARCHAR(10),

    CONSTRAINT fk_estudiante_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 3. TABLA: DOCENTES
-- Información complementaria de los docentes.
-- =====================================================

CREATE TABLE docentes (
    id_docente BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario BIGINT UNSIGNED NOT NULL UNIQUE,
    especialidad VARCHAR(100),

    CONSTRAINT fk_docente_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 4. TABLA: COMPETENCIAS
-- Competencias lingüísticas del idioma inglés.
-- =====================================================

CREATE TABLE competencias (
    id_competencia BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    estado ENUM('ACTIVA', 'INACTIVA') NOT NULL DEFAULT 'ACTIVA'
) ENGINE=InnoDB;

-- =====================================================
-- 5. TABLA: ACTIVIDADES
-- Actividades educativas creadas por los docentes.
-- =====================================================

CREATE TABLE actividades (
    id_actividad BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_competencia BIGINT UNSIGNED NOT NULL,
    id_docente BIGINT UNSIGNED NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    descripcion TEXT,
    instrucciones TEXT,
    nivel VARCHAR(50),
    tipo_actividad VARCHAR(50),
    url_recurso VARCHAR(500),
    estado ENUM('BORRADOR', 'PUBLICADA', 'INACTIVA')
        NOT NULL DEFAULT 'BORRADOR',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_actividad_competencia
        FOREIGN KEY (id_competencia)
        REFERENCES competencias(id_competencia)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_actividad_docente
        FOREIGN KEY (id_docente)
        REFERENCES docentes(id_docente)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 6. TABLA: EVALUACIONES
-- Evaluaciones creadas por los docentes.
-- =====================================================

CREATE TABLE evaluaciones (
    id_evaluacion BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_docente BIGINT UNSIGNED NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    descripcion TEXT,
    fecha_inicio DATETIME,
    fecha_fin DATETIME,
    estado ENUM('BORRADOR', 'PUBLICADA', 'CERRADA')
        NOT NULL DEFAULT 'BORRADOR',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_evaluacion_docente
        FOREIGN KEY (id_docente)
        REFERENCES docentes(id_docente)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 7. TABLA: EVALUACION_COMPETENCIAS
-- Relación entre evaluaciones y competencias.
-- Una evaluación puede medir varias competencias.
-- =====================================================

CREATE TABLE evaluacion_competencias (
    id_evaluacion BIGINT UNSIGNED NOT NULL,
    id_competencia BIGINT UNSIGNED NOT NULL,

    PRIMARY KEY (id_evaluacion, id_competencia),

    CONSTRAINT fk_evalcomp_evaluacion
        FOREIGN KEY (id_evaluacion)
        REFERENCES evaluaciones(id_evaluacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_evalcomp_competencia
        FOREIGN KEY (id_competencia)
        REFERENCES competencias(id_competencia)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 8. TABLA: INTENTOS_EVALUACION
-- Registra cada intento realizado por un estudiante.
-- =====================================================

CREATE TABLE intentos_evaluacion (
    id_intento BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_evaluacion BIGINT UNSIGNED NOT NULL,
    id_estudiante BIGINT UNSIGNED NOT NULL,
    numero_intento INT UNSIGNED NOT NULL DEFAULT 1,
    fecha_inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_fin DATETIME,
    estado ENUM('EN_PROCESO', 'FINALIZADO', 'CANCELADO')
        NOT NULL DEFAULT 'EN_PROCESO',

    UNIQUE (id_evaluacion, id_estudiante, numero_intento),

    CONSTRAINT fk_intento_evaluacion
        FOREIGN KEY (id_evaluacion)
        REFERENCES evaluaciones(id_evaluacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_intento_estudiante
        FOREIGN KEY (id_estudiante)
        REFERENCES estudiantes(id_estudiante)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 9. TABLA: RESULTADOS_COMPETENCIA
-- Almacena las calificaciones por competencia.
-- =====================================================

CREATE TABLE resultados_competencia (
    id_resultado BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_intento BIGINT UNSIGNED NOT NULL,
    id_competencia BIGINT UNSIGNED NOT NULL,
    calificacion DECIMAL(5,2) NOT NULL,
    puntaje_maximo DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    observacion TEXT,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (id_intento, id_competencia),

    CONSTRAINT chk_calificacion
        CHECK (
            calificacion >= 0
            AND puntaje_maximo > 0
            AND calificacion <= puntaje_maximo
        ),

    CONSTRAINT fk_resultado_intento
        FOREIGN KEY (id_intento)
        REFERENCES intentos_evaluacion(id_intento)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_resultado_competencia
        FOREIGN KEY (id_competencia)
        REFERENCES competencias(id_competencia)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =====================================================
-- 10. TABLA: RECOMENDACIONES
-- Registra las actividades recomendadas al estudiante.
-- =====================================================

CREATE TABLE recomendaciones (
    id_recomendacion BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_resultado BIGINT UNSIGNED NOT NULL,
    id_actividad BIGINT UNSIGNED NOT NULL,
    motivo TEXT NOT NULL,
    estado ENUM('PENDIENTE', 'VISTA', 'REALIZADA')
        NOT NULL DEFAULT 'PENDIENTE',
    fecha_generacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_revision DATETIME,

    UNIQUE (id_resultado, id_actividad),

    CONSTRAINT fk_recomendacion_resultado
        FOREIGN KEY (id_resultado)
        REFERENCES resultados_competencia(id_resultado)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_recomendacion_actividad
        FOREIGN KEY (id_actividad)
        REFERENCES actividades(id_actividad)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;
*
/*-------------------------------------------------------------------*/


USE sigai_db;

-- ==========================================
-- 11. TABLA: preguntas_evaluacion
-- ==========================================

CREATE TABLE preguntas_evaluacion (
    id_pregunta BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_evaluacion BIGINT UNSIGNED NOT NULL,
    id_competencia BIGINT UNSIGNED NOT NULL,
    enunciado TEXT NOT NULL,
    tipo_pregunta ENUM(
        'OPCION_MULTIPLE',
        'VERDADERO_FALSO',
        'RESPUESTA_ABIERTA',
        'AUDIO'
    ) NOT NULL,
    puntaje_maximo DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    orden INT UNSIGNED NOT NULL DEFAULT 1,
    estado ENUM('ACTIVA', 'INACTIVA') NOT NULL DEFAULT 'ACTIVA',
    fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id_pregunta),

    UNIQUE KEY uk_pregunta_evaluacion_competencia (
        id_pregunta,
        id_evaluacion,
        id_competencia
    ),

    CONSTRAINT fk_pregunta_evaluacion_competencia
        FOREIGN KEY (id_evaluacion, id_competencia)
        REFERENCES evaluacion_competencias (
            id_evaluacion,
            id_competencia
        )
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_pregunta_puntaje
        CHECK (puntaje_maximo > 0)

) ENGINE=InnoDB;


-- ==========================================
-- 12. TABLA: opciones_pregunta
-- ==========================================

CREATE TABLE opciones_pregunta (
    id_opcion BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_pregunta BIGINT UNSIGNED NOT NULL,
    texto_opcion TEXT NOT NULL,
    es_correcta BOOLEAN NOT NULL DEFAULT FALSE,
    orden INT UNSIGNED NOT NULL DEFAULT 1,

    PRIMARY KEY (id_opcion),

    CONSTRAINT fk_opcion_pregunta
        FOREIGN KEY (id_pregunta)
        REFERENCES preguntas_evaluacion (id_pregunta)
        ON DELETE RESTRICT
        ON UPDATE CASCADE

) ENGINE=InnoDB;


-- ==========================================
-- 13. TABLA: respuestas_estudiante
-- ==========================================

CREATE TABLE respuestas_estudiante (
    id_respuesta BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_intento BIGINT UNSIGNED NOT NULL,
    id_pregunta BIGINT UNSIGNED NOT NULL,
    id_opcion BIGINT UNSIGNED NULL,
    respuesta_texto TEXT NULL,
    archivo_url VARCHAR(500) NULL,
    calificacion_obtenida DECIMAL(5,2) NULL,

    estado_revision ENUM(
        'PENDIENTE',
        'AUTO_CALIFICADA',
        'PENDIENTE_REVISION',
        'CALIFICADA_MANUAL'
    ) NOT NULL DEFAULT 'PENDIENTE',

    observacion TEXT NULL,
    fecha_respuesta TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_revision DATETIME NULL,

    PRIMARY KEY (id_respuesta),

    UNIQUE KEY uk_respuesta_intento_pregunta (
        id_intento,
        id_pregunta
    ),

    CONSTRAINT fk_respuesta_intento
        FOREIGN KEY (id_intento)
        REFERENCES intentos_evaluacion (id_intento)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_respuesta_pregunta
        FOREIGN KEY (id_pregunta)
        REFERENCES preguntas_evaluacion (id_pregunta)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_respuesta_opcion
        FOREIGN KEY (id_opcion)
        REFERENCES opciones_pregunta (id_opcion)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_respuesta_calificacion
        CHECK (
            calificacion_obtenida IS NULL
            OR calificacion_obtenida >= 0
        )

) ENGINE=InnoDB;
