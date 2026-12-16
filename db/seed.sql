USE sigai_db;

-- Registrar las cuatro competencias del idioma inglés

INSERT INTO competencias (nombre, descripcion)
VALUES
(
    'Reading',
    'Comprensión lectora del idioma inglés.'
),
(
    'Listening',
    'Comprensión auditiva del idioma inglés.'
),
(
    'Writing',
    'Producción escrita en el idioma inglés.'
),
(
    'Speaking',
    'Expresión oral y comunicación verbal en inglés.'
);

-- Consultar las competencias registradas

SELECT
    id_competencia,
    nombre,
    descripcion,
    estado
FROM competencias;