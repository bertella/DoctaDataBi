import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateCreateFnReto1,
  validateCreateFnReto2,
  validateCreateFnReto3,
  validateDropFnReto1,
  validateDropFnReto2,
  validateDropFnReto3,
  validateFnIntroReto1,
  validateFnIntroReto2,
  validateFnIntroReto3,
  validateFnVsProcReto1,
  validateFnVsProcReto2,
  validateFnVsProcReto3,
  validateShowFnReto1,
  validateShowFnReto2,
  validateShowFnReto3,
} from './storedFunctionsValidators';

export type StoredFunctionsLessonKey =
  | 'intro'
  | 'create-function'
  | 'show-functions'
  | 'drop-function'
  | 'funciones-vs-procedimientos';

export interface StoredFunctionsLessonMeta {
  key: StoredFunctionsLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const STORED_FUNCTIONS_LESSONS: StoredFunctionsLessonMeta[] = [
  {
    key: 'intro',
    path: '/campus/leccion-14-0',
    aliasPath: '/leccion-14-0',
    code: '14.0',
    title: 'Lección 14.0 · Introducción a funciones almacenadas',
    subtitle: 'Qué son, por qué complementan a las nativas y tu primera función',
    headerBadge: 'Funciones Almacenadas · Lección 14.0',
    config: {
      lessonHeaderLabel: 'Lección 14.0 · Introducción a funciones almacenadas',
      moduleSubtitle: 'Funciones Almacenadas',
      completedTitle: 'Lección 14.0 completada',
      allowDml: true,
      defaultQuery: '-- Creá y ejecutá tu primera función almacenada\n',
      stepShortLabels: [
        'Qué son y para qué sirven',
        'Funciones nativas vs propias',
        'Primera función con RETURN',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_14_0_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_14_0_completed',
      nextLesson: {
        label: 'Ir a Lección 14.1 · CREATE FUNCTION',
        to: '/campus/leccion-14-1',
      },
      sections: [
        {
          id: 'fn-intro-que-es',
          number: '01',
          title: '¿Qué es una función almacenada y para qué sirve?',
          summary:
            'Una función almacenada es lógica SQL reutilizable que recibe valores de entrada (IN) y siempre devuelve un único valor escalar, lista para usarse dentro de SELECT, WHERE y ORDER BY.',
          paragraphs: [
            'Antes aprendiste funciones integradas de MySQL como CONCAT(), ROUND() o COALESCE(). Ahora damos el siguiente paso: crear tus propias funciones guardadas dentro de la base de datos para expresar reglas de negocio propias (por ejemplo calcular el precio con IVA, un descuento o clasificar stock).',
            'A diferencia de un procedimiento almacenado —que se ejecuta con CALL y puede devolver varios resultados o modificar datos—, una función se invoca directamente dentro de cualquier expresión SQL como si fuera nativa.',
          ],
          examples: [
            {
              label: 'Tu primera función almacenada',
              sql: "DELIMITER //\n\nCREATE FUNCTION fn_saludo()\nRETURNS VARCHAR(30)\nDETERMINISTIC\nBEGIN\n    RETURN 'Hola desde tienda_mysql';\nEND //\n\nDELIMITER ;\n\nSELECT fn_saludo() AS mensaje;",
            },
          ],
        },
        {
          id: 'fn-intro-vs-nativas',
          number: '02',
          title: 'Tres reglas clave antes de empezar',
          summary:
            'MySQL exige cumplir tres reglas al crear una función almacenada: tipo de retorno declarado, parámetros solo IN y al menos un RETURN.',
          paragraphs: [
            '• RETURNS tipo_dato: declara el tipo exacto del único valor que devolverá la función.',
            '• Solo parámetros IN: no podés usar OUT ni INOUT como en los procedimientos.',
            '• RETURN obligatorio: toda ruta de ejecución tiene que terminar devolviendo un valor.',
            '• DETERMINISTIC / READS SQL DATA: indican a MySQL si el resultado es siempre igual para las mismas entradas y si consulta tablas.',
          ],
          examples: [
            {
              label: 'Usar una función propia dentro de SELECT',
              sql: 'DELIMITER //\n\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\n\nDELIMITER ;\n\nSELECT nombre, precio, fn_precio_con_iva(precio) AS precio_iva\nFROM productos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'fn-intro-resumen',
          number: '03',
          title: '¿Cuándo conviene crear una función?',
          summary:
            'Pensá en funciones almacenadas cuando repetís el mismo cálculo o clasificación en muchas consultas, reportes o vistas.',
          paragraphs: [
            'Si una regla cambia —por ejemplo el porcentaje de IVA pasa del 21% al 22%—, la actualizás en un solo lugar en lugar de editar decenas de consultas.',
          ],
          examples: [
            {
              label: 'Filtrar productos usando tu propia función',
              sql: 'DELIMITER //\n\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\n\nDELIMITER ;\n\nSELECT nombre, precio, fn_precio_con_iva(precio) AS con_iva\nFROM productos\nWHERE fn_precio_con_iva(precio) > 500\nORDER BY con_iva DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'fn-intro-reto-1',
          number: 1,
          title: 'Reto 1: Tu primera función fn_saludo',
          description:
            "Creá fn_saludo() que retorne 'Hola MySQL' y ejecutá SELECT fn_saludo();.",
          starterSql: '-- Usá DELIMITER // para definir fn_saludo()\n',
          conceptualHint:
            "CREATE FUNCTION fn_saludo() RETURNS VARCHAR(20) DETERMINISTIC BEGIN RETURN 'Hola MySQL'; END",
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_saludo()\nRETURNS VARCHAR(20)\nDETERMINISTIC\nBEGIN\n    RETURN ___; \nEND //\nDELIMITER ;\n\nSELECT fn_saludo();",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_saludo()\nRETURNS VARCHAR(20)\nDETERMINISTIC\nBEGIN\n    RETURN 'Hola MySQL';\nEND //\nDELIMITER ;\n\nSELECT fn_saludo();",
          validate: validateFnIntroReto1,
        },
        {
          id: 'fn-intro-reto-2',
          number: 2,
          title: 'Reto 2: Función matemática determinista',
          description:
            'Creá fn_doble(n INT) RETURNS INT DETERMINISTIC que devuelva n * 2.',
          starterSql: '-- Definí fn_doble(n INT)\n',
          conceptualHint: 'El cuerpo solo necesita RETURN n * 2;.',
          structureSkeleton:
            'DELIMITER //\nCREATE FUNCTION fn_doble(n INT)\nRETURNS INT\nDETERMINISTIC\nBEGIN\n    RETURN ___; \nEND //\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\nCREATE FUNCTION fn_doble(n INT)\nRETURNS INT\nDETERMINISTIC\nBEGIN\n    RETURN n * 2;\nEND //\nDELIMITER ;',
          validate: validateFnIntroReto2,
        },
        {
          id: 'fn-intro-reto-3',
          number: 3,
          title: 'Reto 3: Precio con IVA en productos',
          description:
            'Creá fn_precio_con_iva(precio DECIMAL(10,2)) que retorne ROUND(precio * 1.21, 2) y usala en un SELECT sobre productos.',
          starterSql: '-- Creá fn_precio_con_iva y llamala en SELECT ... FROM productos\n',
          conceptualHint:
            'Después de DELIMITER ; ejecutá SELECT nombre, precio, fn_precio_con_iva(precio) AS precio_iva FROM productos LIMIT 5;',
          structureSkeleton:
            'DELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_precio_con_iva(precio) AS precio_iva\nFROM productos\nLIMIT 5;',
          solutionSql:
            'DELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_precio_con_iva(precio) AS precio_iva\nFROM productos\nLIMIT 5;',
          validate: validateFnIntroReto3,
        },
      ],
    },
  },
  {
    key: 'create-function',
    path: '/campus/leccion-14-1',
    aliasPath: '/leccion-14-1',
    code: '14.1',
    title: 'Lección 14.1 · CREATE FUNCTION',
    subtitle: 'Sintaxis, parámetros IN, DETERMINISTIC, READS SQL DATA e IF',
    headerBadge: 'Funciones Almacenadas · Lección 14.1',
    config: {
      lessonHeaderLabel: 'Lección 14.1 · CREATE FUNCTION',
      moduleSubtitle: 'Funciones Almacenadas',
      completedTitle: 'Lección 14.1 completada',
      allowDml: true,
      defaultQuery: '-- Probá CREATE FUNCTION con parámetros, consultas y condicionales\n',
      stepShortLabels: [
        'Sintaxis y parámetros IN',
        'DETERMINISTIC vs NOT',
        'Leer datos y lógica IF',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_14_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_14_1_completed',
      nextLesson: {
        label: 'Ir a Lección 14.2 · SHOW FUNCTIONS',
        to: '/campus/leccion-14-2',
      },
      sections: [
        {
          id: 'cfn-sintaxis',
          number: '01',
          title: 'Sintaxis y parámetros solo IN',
          summary:
            'CREATE FUNCTION define el nombre, parámetros de entrada (siempre IN), tipo RETURNS, características y el bloque BEGIN...END con RETURN.',
          paragraphs: [
            'No se pueden declarar parámetros OUT ni INOUT en una función almacenada; si lo intentás, MySQL rechaza la sentencia.',
          ],
          examples: [
            {
              label: 'Aplicar distintos descuentos con dos parámetros IN',
              sql: 'DELIMITER //\n\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\n\nDELIMITER ;\n\nSELECT nombre, precio,\n       fn_descuento(precio, 10) AS con_10_pct,\n       fn_descuento(precio, 20) AS con_20_pct\nFROM productos\nWHERE precio > 500;',
            },
          ],
        },
        {
          id: 'cfn-det',
          number: '02',
          title: 'DETERMINISTIC vs NOT DETERMINISTIC',
          summary:
            'Una función es DETERMINISTIC cuando siempre devuelve el mismo valor para los mismos parámetros; en cambio, si usa CURDATE(), NOW() o RAND(), es NOT DETERMINISTIC.',
          paragraphs: [
            '• DETERMINISTIC: cálculos puros (IVA, descuentos, área de círculo). MySQL puede optimizar o cachear.',
            '• NOT DETERMINISTIC: resultados dependientes del momento o aleatorios (días desde una fecha).',
            '• READS SQL DATA: se declara cuando el cuerpo hace SELECT sobre tablas.',
          ],
          examples: [
            {
              label: 'Función determinista con PI()',
              sql: 'DELIMITER //\n\nCREATE FUNCTION fn_area_circulo(radio DECIMAL(10,2))\nRETURNS DECIMAL(10,4)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(PI() * radio * radio, 4);\nEND //\n\nDELIMITER ;\n\nSELECT fn_area_circulo(5) AS area_r5;',
            },
            {
              label: 'Función NOT DETERMINISTIC con DATEDIFF y CURDATE',
              sql: 'DELIMITER //\n\nCREATE FUNCTION fn_dias_desde_pedido(fecha_ped DATE)\nRETURNS INT\nNOT DETERMINISTIC\nREADS SQL DATA\nBEGIN\n    RETURN DATEDIFF(CURDATE(), fecha_ped);\nEND //\n\nDELIMITER ;\n\nSELECT id, fecha_pedido, fn_dias_desde_pedido(fecha_pedido) AS dias\nFROM pedidos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'cfn-datos-if',
          number: '03',
          title: 'Leer tablas con SELECT INTO y lógica condicional IF',
          summary:
            'Podés declarar variables locales con DECLARE, cargar datos con SELECT ... INTO y devolver clasificaciones con IF...ELSEIF...ELSE.',
          paragraphs: [
            'Cuando una función consulta otra tabla se declara READS SQL DATA y suele usarse COALESCE() para manejar el caso de fila inexistente.',
          ],
          examples: [
            {
              label: 'Obtener el nombre de la categoría (READS SQL DATA)',
              sql: "DELIMITER //\n\nCREATE FUNCTION fn_nombre_categoria(cat_id INT)\nRETURNS VARCHAR(50)\nREADS SQL DATA\nBEGIN\n    DECLARE v_nombre VARCHAR(50);\n\n    SELECT nombre INTO v_nombre\n    FROM categorias WHERE id = cat_id;\n\n    RETURN COALESCE(v_nombre, 'Sin categoría');\nEND //\n\nDELIMITER ;\n\nSELECT nombre, precio, fn_nombre_categoria(categoria_id) AS categoria\nFROM productos\nLIMIT 5;",
            },
            {
              label: 'Clasificar nivel de stock y filtrar en WHERE',
              sql: "DELIMITER //\n\nCREATE FUNCTION fn_nivel_stock(stock INT)\nRETURNS VARCHAR(20)\nDETERMINISTIC\nBEGIN\n    IF stock = 0 THEN\n        RETURN 'Agotado';\n    ELSEIF stock < 20 THEN\n        RETURN 'Bajo';\n    ELSEIF stock < 50 THEN\n        RETURN 'Normal';\n    ELSEIF stock < 100 THEN\n        RETURN 'Alto';\n    ELSE\n        RETURN 'Sobrestock';\n    END IF;\nEND //\n\nDELIMITER ;\n\nSELECT nombre, stock, fn_nivel_stock(stock) AS nivel\nFROM productos\nWHERE fn_nivel_stock(stock) IN ('Bajo', 'Normal')\nORDER BY stock;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'cfn-reto-1',
          number: 1,
          title: 'Reto 1: Función fn_descuento',
          description:
            'Creá fn_descuento(precio DECIMAL(10,2), porcentaje INT) que retorne el precio descontado redondeado a 2 decimales.',
          starterSql: '-- Usá ROUND(precio * (1 - porcentaje / 100.0), 2)\n',
          conceptualHint: 'Dos parámetros IN separados por coma y DETERMINISTIC.',
          structureSkeleton:
            'DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ___; \nEND //\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\nDELIMITER ;',
          validate: validateCreateFnReto1,
        },
        {
          id: 'cfn-reto-2',
          number: 2,
          title: 'Reto 2: Función que lee tablas',
          description:
            "Creá fn_nombre_categoria(cat_id INT) con READS SQL DATA que busque en categorias y devuelva 'Sin categoría' si no existe.",
          starterSql: '-- Declarar v_nombre y usar SELECT ... INTO + COALESCE\n',
          conceptualHint:
            "RETURN COALESCE(v_nombre, 'Sin categoría');",
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_nombre_categoria(cat_id INT)\nRETURNS VARCHAR(50)\nREADS SQL DATA\nBEGIN\n    DECLARE v_nombre VARCHAR(50);\n    SELECT nombre INTO v_nombre FROM categorias WHERE id = cat_id;\n    RETURN ___; \nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_nombre_categoria(cat_id INT)\nRETURNS VARCHAR(50)\nREADS SQL DATA\nBEGIN\n    DECLARE v_nombre VARCHAR(50);\n    SELECT nombre INTO v_nombre FROM categorias WHERE id = cat_id;\n    RETURN COALESCE(v_nombre, 'Sin categoría');\nEND //\nDELIMITER ;",
          validate: validateCreateFnReto2,
        },
        {
          id: 'cfn-reto-3',
          number: 3,
          title: 'Reto 3: fn_nivel_stock usada en WHERE',
          description:
            "Creá fn_nivel_stock(stock INT) ('Agotado' si 0, 'Bajo' si <20, 'Normal' si <50, 'Alto' si <100, else 'Sobrestock') y filtrá los productos con nivel 'Bajo'.",
          starterSql: '-- Creá fn_nivel_stock y luego filtrá en WHERE\n',
          conceptualHint:
            "WHERE fn_nivel_stock(stock) = 'Bajo'",
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_nivel_stock(stock INT)\nRETURNS VARCHAR(20)\nDETERMINISTIC\nBEGIN\n    IF stock = 0 THEN\n        RETURN 'Agotado';\n    ELSEIF stock < 20 THEN\n        RETURN 'Bajo';\n    ELSEIF stock < 50 THEN\n        RETURN 'Normal';\n    ELSEIF stock < 100 THEN\n        RETURN 'Alto';\n    ELSE\n        RETURN 'Sobrestock';\n    END IF;\nEND //\nDELIMITER ;\n\nSELECT nombre, stock, fn_nivel_stock(stock) AS nivel\nFROM productos\nWHERE fn_nivel_stock(stock) = 'Bajo';",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_nivel_stock(stock INT)\nRETURNS VARCHAR(20)\nDETERMINISTIC\nBEGIN\n    IF stock = 0 THEN\n        RETURN 'Agotado';\n    ELSEIF stock < 20 THEN\n        RETURN 'Bajo';\n    ELSEIF stock < 50 THEN\n        RETURN 'Normal';\n    ELSEIF stock < 100 THEN\n        RETURN 'Alto';\n    ELSE\n        RETURN 'Sobrestock';\n    END IF;\nEND //\nDELIMITER ;\n\nSELECT nombre, stock, fn_nivel_stock(stock) AS nivel\nFROM productos\nWHERE fn_nivel_stock(stock) = 'Bajo';",
          validate: validateCreateFnReto3,
        },
      ],
    },
  },
  {
    key: 'show-functions',
    path: '/campus/leccion-14-2',
    aliasPath: '/leccion-14-2',
    code: '14.2',
    title: 'Lección 14.2 · SHOW FUNCTIONS',
    subtitle: 'SHOW FUNCTION STATUS, SHOW CREATE FUNCTION e information_schema',
    headerBadge: 'Funciones Almacenadas · Lección 14.2',
    config: {
      lessonHeaderLabel: 'Lección 14.2 · SHOW FUNCTIONS',
      moduleSubtitle: 'Funciones Almacenadas',
      completedTitle: 'Lección 14.2 completada',
      allowDml: true,
      defaultQuery: '-- Inspeccioná las funciones creadas en tienda_mysql\n',
      stepShortLabels: [
        'SHOW FUNCTION STATUS',
        'SHOW CREATE FUNCTION',
        'information_schema',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_14_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_14_2_completed',
      nextLesson: {
        label: 'Ir a Lección 14.3 · DROP FUNCTION',
        to: '/campus/leccion-14-3',
      },
      sections: [
        {
          id: 'sfn-status',
          number: '01',
          title: 'SHOW FUNCTION STATUS y filtros con LIKE',
          summary:
            'SHOW FUNCTION STATUS lista todas las funciones almacenadas, su tipo, definidor, fechas y tipo de seguridad.',
          paragraphs: [
            "Podés filtrar por base de datos (Db = 'tienda_mysql'), por patrón (Name LIKE 'fn_%') o por Definer.",
          ],
          examples: [
            {
              label: 'Crear y listar funciones de tienda_mysql',
              sql: "DELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW FUNCTION STATUS WHERE Db = 'tienda_mysql' AND Name LIKE 'fn_%';",
            },
          ],
        },
        {
          id: 'sfn-create',
          number: '02',
          title: 'SHOW CREATE FUNCTION',
          summary:
            'Muestra la sentencia CREATE FUNCTION exacta que MySQL almacena en el catálogo (ideal antes de modificar una función con DROP + CREATE).',
          paragraphs: [
            'En consola MySQL suele agregarse \\G al final para leer la definición verticalmente; en el simulador podés ejecutarlo con ; o \\G.',
          ],
          examples: [
            {
              label: 'Ver definición completa',
              sql: 'DELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW CREATE FUNCTION fn_precio_con_iva;',
            },
          ],
        },
        {
          id: 'sfn-meta',
          number: '03',
          title: 'information_schema.ROUTINES y PARAMETERS',
          summary:
            'Estas vistas del sistema permiten auditar tipos de retorno, parámetros IN y comparar cuántas funciones y procedimientos hay en la base.',
          paragraphs: [
            "En ROUTINES filtrá ROUTINE_TYPE = 'FUNCTION'; en PARAMETERS revisá el orden, nombre, tipo y modo (siempre IN en funciones).",
          ],
          examples: [
            {
              label: 'Consultar ROUTINES para FUNCTION',
              sql: "DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\nDELIMITER ;\n\nSELECT ROUTINE_NAME AS nombre, ROUTINE_TYPE AS tipo, DATA_TYPE AS tipo_retorno, IS_DETERMINISTIC AS determinista, SQL_DATA_ACCESS AS acceso_datos\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql' AND ROUTINE_TYPE = 'FUNCTION';",
            },
            {
              label: 'Ver parámetros de fn_descuento en PARAMETERS',
              sql: "DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\nDELIMITER ;\n\nSELECT PARAMETER_NAME AS parametro, DATA_TYPE AS tipo, PARAMETER_MODE AS modo, ORDINAL_POSITION AS posicion\nFROM information_schema.PARAMETERS\nWHERE SPECIFIC_SCHEMA = 'tienda_mysql' AND SPECIFIC_NAME = 'fn_descuento'\nORDER BY ORDINAL_POSITION;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'sfn-reto-1',
          number: 1,
          title: 'Reto 1: Listar con SHOW FUNCTION STATUS',
          description:
            "Creá fn_iva(p DECIMAL(10,2)) y ejecutá SHOW FUNCTION STATUS WHERE Db = 'tienda_mysql';.",
          starterSql: '-- Creá fn_iva y listala\n',
          conceptualHint: "SHOW FUNCTION STATUS WHERE Db = 'tienda_mysql';",
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_iva(p DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(p * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW FUNCTION STATUS WHERE Db = 'tienda_mysql';",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_iva(p DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(p * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW FUNCTION STATUS WHERE Db = 'tienda_mysql';",
          validate: validateShowFnReto1,
        },
        {
          id: 'sfn-reto-2',
          number: 2,
          title: 'Reto 2: Inspeccionar con SHOW CREATE FUNCTION',
          description:
            'Creá fn_iva(p DECIMAL(10,2)) y revisá su definición con SHOW CREATE FUNCTION fn_iva;.',
          starterSql: '-- Creá fn_iva y mostrale su CREATE FUNCTION\n',
          conceptualHint: 'SHOW CREATE FUNCTION fn_iva;',
          structureSkeleton:
            'DELIMITER //\nCREATE FUNCTION fn_iva(p DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(p * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW CREATE FUNCTION ___;',
          solutionSql:
            'DELIMITER //\nCREATE FUNCTION fn_iva(p DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(p * 1.21, 2);\nEND //\nDELIMITER ;\n\nSHOW CREATE FUNCTION fn_iva;',
          validate: validateShowFnReto2,
        },
        {
          id: 'sfn-reto-3',
          number: 3,
          title: 'Reto 3: Consultar parámetros en information_schema',
          description:
            "Creá fn_descuento(precio DECIMAL(10,2), porcentaje INT) y consultá sus parámetros en information_schema.PARAMETERS.",
          starterSql: '-- Usá information_schema.PARAMETERS\n',
          conceptualHint:
            "SELECT PARAMETER_NAME, DATA_TYPE, PARAMETER_MODE FROM information_schema.PARAMETERS WHERE SPECIFIC_SCHEMA = 'tienda_mysql' AND SPECIFIC_NAME = 'fn_descuento';",
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\nDELIMITER ;\n\nSELECT PARAMETER_NAME, DATA_TYPE, PARAMETER_MODE, ORDINAL_POSITION\nFROM information_schema.PARAMETERS\nWHERE SPECIFIC_SCHEMA = 'tienda_mysql' AND SPECIFIC_NAME = 'fn_descuento'\nORDER BY ORDINAL_POSITION;",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_descuento(precio DECIMAL(10,2), porcentaje INT)\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * (1 - porcentaje / 100.0), 2);\nEND //\nDELIMITER ;\n\nSELECT PARAMETER_NAME, DATA_TYPE, PARAMETER_MODE, ORDINAL_POSITION\nFROM information_schema.PARAMETERS\nWHERE SPECIFIC_SCHEMA = 'tienda_mysql' AND SPECIFIC_NAME = 'fn_descuento'\nORDER BY ORDINAL_POSITION;",
          validate: validateShowFnReto3,
        },
      ],
    },
  },
  {
    key: 'drop-function',
    path: '/campus/leccion-14-3',
    aliasPath: '/leccion-14-3',
    code: '14.3',
    title: 'Lección 14.3 · DROP FUNCTION',
    subtitle: 'Eliminación segura con IF EXISTS, dependencias y DROP + CREATE',
    headerBadge: 'Funciones Almacenadas · Lección 14.3',
    config: {
      lessonHeaderLabel: 'Lección 14.3 · DROP FUNCTION',
      moduleSubtitle: 'Funciones Almacenadas',
      completedTitle: 'Lección 14.3 completada',
      allowDml: true,
      defaultQuery: '-- Practicá DROP FUNCTION e IF EXISTS\n',
      stepShortLabels: [
        'DROP FUNCTION e IF EXISTS',
        'Verificar dependencias',
        'Actualizar con DROP + CREATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_14_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_14_3_completed',
      nextLesson: {
        label: 'Ir a Lección 14.4 · Funciones vs Procedimientos',
        to: '/campus/leccion-14-4',
      },
      sections: [
        {
          id: 'dfn-basico',
          number: '01',
          title: 'Eliminar funciones con DROP FUNCTION',
          summary:
            'DROP FUNCTION elimina una función almacenada de forma permanente. Con IF EXISTS evitás el ERROR 1305 y obtenés solo una Note 1305.',
          paragraphs: [
            '• DROP FUNCTION y DROP PROCEDURE no son intercambiables.',
            '• Requiere privilegio ALTER ROUTINE o ser el DEFINER de la función.',
          ],
          examples: [
            {
              label: 'Crear, probar y eliminar fn_test',
              sql: "DELIMITER //\nCREATE FUNCTION fn_test()\nRETURNS VARCHAR(20) DETERMINISTIC\nBEGIN\n    RETURN 'Hola MySQL';\nEND //\nDELIMITER ;\n\nDROP FUNCTION fn_test;\nDROP FUNCTION IF EXISTS fn_inexistente;\nSHOW WARNINGS;",
            },
          ],
        },
        {
          id: 'dfn-deps',
          number: '02',
          title: 'Verificar dependencias antes de borrar',
          summary:
            'Podés buscar referencias al nombre de la función en information_schema.ROUTINES y information_schema.VIEWS antes de eliminarla.',
          paragraphs: [
            'Una vez eliminada la función, las vistas o consultas que la invocan fallarán al ejecutarse.',
          ],
          examples: [
            {
              label: 'Buscar referencias en ROUTINES',
              sql: "SELECT ROUTINE_NAME, ROUTINE_TYPE\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql'\nAND ROUTINE_DEFINITION LIKE '%fn_precio_con_iva%';",
            },
          ],
        },
        {
          id: 'dfn-recrear',
          number: '03',
          title: 'Patrón DROP + CREATE para actualizar',
          summary:
            'Como MySQL no permite cambiar el cuerpo ni los parámetros con ALTER FUNCTION, se guarda la definición, se elimina y se vuelve a crear.',
          paragraphs: [
            'El flujo seguro es: SHOW CREATE FUNCTION → DROP FUNCTION IF EXISTS → CREATE FUNCTION con la lógica nueva.',
          ],
          examples: [
            {
              label: 'Actualizar IVA de 21% a 22%',
              sql: 'DROP FUNCTION IF EXISTS fn_precio_con_iva;\n\nDELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.22, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_precio_con_iva(precio) AS con_iva_22\nFROM productos\nLIMIT 4;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dfn-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar fn_test con IF EXISTS',
          description:
            'Creá fn_test() y eliminala usando DROP FUNCTION IF EXISTS fn_test;.',
          starterSql:
            "DELIMITER //\nCREATE FUNCTION fn_test()\nRETURNS VARCHAR(20) DETERMINISTIC\nBEGIN\n    RETURN 'Hola';\nEND //\nDELIMITER ;\n\n-- Eliminá fn_test\n",
          conceptualHint: 'DROP FUNCTION IF EXISTS fn_test;',
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_test()\nRETURNS VARCHAR(20) DETERMINISTIC\nBEGIN\n    RETURN 'Hola';\nEND //\nDELIMITER ;\n\nDROP FUNCTION IF EXISTS ___;",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_test()\nRETURNS VARCHAR(20) DETERMINISTIC\nBEGIN\n    RETURN 'Hola';\nEND //\nDELIMITER ;\n\nDROP FUNCTION IF EXISTS fn_test;",
          validate: validateDropFnReto1,
        },
        {
          id: 'dfn-reto-2',
          number: 2,
          title: 'Reto 2: Comprobar la Note 1305',
          description:
            'Ejecutá DROP FUNCTION IF EXISTS fn_inexistente; seguido de SHOW WARNINGS;.',
          starterSql: '-- Probá IF EXISTS en una función inexistente\n',
          conceptualHint:
            'DROP FUNCTION IF EXISTS fn_inexistente;\nSHOW WARNINGS;',
          structureSkeleton:
            'DROP FUNCTION IF EXISTS fn_inexistente;\nSHOW ___;',
          solutionSql:
            'DROP FUNCTION IF EXISTS fn_inexistente;\nSHOW WARNINGS;',
          validate: validateDropFnReto2,
        },
        {
          id: 'dfn-reto-3',
          number: 3,
          title: 'Reto 3: Actualizar IVA al 22%',
          description:
            'Usá DROP FUNCTION IF EXISTS fn_precio_con_iva; y recreala multiplicando el precio por 1.22.',
          starterSql: '-- Patrón DROP + CREATE\n',
          conceptualHint: 'RETURN ROUND(precio * 1.22, 2);',
          structureSkeleton:
            'DROP FUNCTION IF EXISTS fn_precio_con_iva;\n\nDELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.22, 2);\nEND //\nDELIMITER ;',
          solutionSql:
            'DROP FUNCTION IF EXISTS fn_precio_con_iva;\n\nDELIMITER //\nCREATE FUNCTION fn_precio_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.22, 2);\nEND //\nDELIMITER ;',
          validate: validateDropFnReto3,
        },
      ],
    },
  },
  {
    key: 'funciones-vs-procedimientos',
    path: '/campus/leccion-14-4',
    aliasPath: '/leccion-14-4',
    code: '14.4',
    title: 'Lección 14.4 · Funciones vs Procedimientos',
    subtitle: 'Cuándo usar cada uno, restricciones y ejemplo comparativo',
    headerBadge: 'Funciones Almacenadas · Lección 14.4',
    config: {
      lessonHeaderLabel: 'Lección 14.4 · Funciones vs Procedimientos',
      moduleSubtitle: 'Funciones Almacenadas',
      completedTitle: 'Lección 14.4 completada',
      allowDml: true,
      defaultQuery: '-- Compará funciones almacenadas y procedimientos\n',
      stepShortLabels: [
        'Diferencias clave',
        'Ejemplo comparativo',
        'Restricciones y rendimiento',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_14_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_14_4_completed',
      nextLesson: {
        label: 'Ir a Lección 15.0 · Introducción a Triggers',
        to: '/campus/leccion-15-0',
      },
      sections: [
        {
          id: 'fvp-diff',
          number: '01',
          title: 'Diferencias principales',
          summary:
            'Las funciones se integran dentro de consultas SQL y devuelven un único valor; los procedimientos se ejecutan con CALL, aceptan OUT/INOUT y manejan múltiples pasos o transacciones.',
          paragraphs: [
            '• Invocación: SELECT fn_nombre() vs CALL sp_nombre().',
            '• Retorno: obligatorio (1 valor) en función vs opcional (múltiples result sets) en procedimiento.',
            '• Parámetros: solo IN en función vs IN, OUT e INOUT en procedimiento.',
            '• Transacciones / tablas temporales / PREPARE: solo disponibles en procedimientos.',
          ],
          examples: [
            {
              label: 'Función integrada en SELECT, WHERE y ORDER BY',
              sql: 'DELIMITER //\nCREATE FUNCTION fn_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_con_iva(precio) AS precio_iva\nFROM productos\nWHERE fn_con_iva(precio) > 500\nORDER BY fn_con_iva(precio) DESC;',
            },
          ],
        },
        {
          id: 'fvp-comparativo',
          number: '02',
          title: 'El mismo cálculo como función y como procedimiento',
          summary:
            'Calculamos el gasto total de un cliente en pedidos con ambos enfoques para ver claramente cómo se consume cada uno.',
          paragraphs: [
            'La función se integra directamente en el SELECT; el procedimiento necesita CALL y una variable de sesión @total.',
          ],
          examples: [
            {
              label: 'Versión función (se integra en SELECT)',
              sql: 'DELIMITER //\nCREATE FUNCTION fn_total_cliente(cli_id INT)\nRETURNS DECIMAL(10,2)\nREADS SQL DATA\nBEGIN\n    DECLARE v_total DECIMAL(10,2);\n    SELECT COALESCE(SUM(total), 0) INTO v_total\n    FROM pedidos WHERE cliente_id = cli_id;\n    RETURN v_total;\nEND //\nDELIMITER ;\n\nSELECT nombre, fn_total_cliente(id) AS gasto_total\nFROM clientes\nWHERE fn_total_cliente(id) > 0\nORDER BY gasto_total DESC\nLIMIT 5;',
            },
            {
              label: 'Versión procedimiento (requiere CALL + @variable)',
              sql: 'DELIMITER //\nCREATE PROCEDURE sp_total_cliente(IN cli_id INT, OUT total DECIMAL(10,2))\nBEGIN\n    SELECT COALESCE(SUM(total), 0) INTO total\n    FROM pedidos WHERE cliente_id = cli_id;\nEND //\nDELIMITER ;\n\nCALL sp_total_cliente(1, @total);\nSELECT @total AS gasto_cliente_1;',
            },
          ],
        },
        {
          id: 'fvp-perf',
          number: '03',
          title: 'Restricciones y rendimiento',
          summary:
            'Evitá funciones que hagan consultas SQL fila por fila sobre tablas gigantes: un JOIN o subconsulta agregada suele rendir mucho mejor.',
          paragraphs: [
            '• Una función no puede devolver múltiples result sets ni ejecutar COMMIT/ROLLBACK.',
            '• Tampoco puede usar tablas temporales ni sentencias preparadas (PREPARE/EXECUTE).',
            '• En la siguiente sección empezamos Triggers para automatizar reacciones ante INSERT, UPDATE y DELETE.',
          ],
          examples: [
            {
              label: 'Contar funciones vs procedimientos en ROUTINES',
              sql: "DELIMITER //\nCREATE FUNCTION fn_demo() RETURNS INT DETERMINISTIC BEGIN RETURN 1; END //\nCREATE PROCEDURE sp_demo() BEGIN SELECT 1; END //\nDELIMITER ;\n\nSELECT ROUTINE_TYPE AS tipo, COUNT(*) AS total\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql'\nGROUP BY ROUTINE_TYPE;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'fvp-reto-1',
          number: 1,
          title: 'Reto 1: fn_con_iva en SELECT, WHERE y ORDER BY',
          description:
            'Creá fn_con_iva(precio DECIMAL(10,2)) y usala para mostrar, filtrar (> 1000) y ordenar descendentemente productos.',
          starterSql: '-- Creá fn_con_iva y usala en las 3 cláusulas\n',
          conceptualHint:
            'WHERE fn_con_iva(precio) > 1000 ORDER BY fn_con_iva(precio) DESC',
          structureSkeleton:
            'DELIMITER //\nCREATE FUNCTION fn_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_con_iva(precio) AS precio_iva\nFROM productos\nWHERE fn_con_iva(precio) > 1000\nORDER BY fn_con_iva(precio) DESC;',
          solutionSql:
            'DELIMITER //\nCREATE FUNCTION fn_con_iva(precio DECIMAL(10,2))\nRETURNS DECIMAL(10,2) DETERMINISTIC\nBEGIN\n    RETURN ROUND(precio * 1.21, 2);\nEND //\nDELIMITER ;\n\nSELECT nombre, precio, fn_con_iva(precio) AS precio_iva\nFROM productos\nWHERE fn_con_iva(precio) > 1000\nORDER BY fn_con_iva(precio) DESC;',
          validate: validateFnVsProcReto1,
        },
        {
          id: 'fvp-reto-2',
          number: 2,
          title: 'Reto 2: Contar FUNCTION y PROCEDURE',
          description:
            'Creá al menos una función y un procedimiento, luego agrupalos por ROUTINE_TYPE en information_schema.ROUTINES.',
          starterSql: '-- Creá 1 función + 1 procedimiento y contalos por tipo\n',
          conceptualHint: 'GROUP BY ROUTINE_TYPE en information_schema.ROUTINES.',
          structureSkeleton:
            "DELIMITER //\nCREATE FUNCTION fn_total_cliente(cli_id INT) RETURNS DECIMAL(10,2) DETERMINISTIC BEGIN RETURN 0; END //\nCREATE PROCEDURE sp_total_cliente(IN cli_id INT) BEGIN SELECT cli_id; END //\nDELIMITER ;\n\nSELECT ROUTINE_TYPE AS tipo, COUNT(*) AS total\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql'\nGROUP BY ROUTINE_TYPE;",
          solutionSql:
            "DELIMITER //\nCREATE FUNCTION fn_total_cliente(cli_id INT) RETURNS DECIMAL(10,2) DETERMINISTIC BEGIN RETURN 0; END //\nCREATE PROCEDURE sp_total_cliente(IN cli_id INT) BEGIN SELECT cli_id; END //\nDELIMITER ;\n\nSELECT ROUTINE_TYPE AS tipo, COUNT(*) AS total\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql'\nGROUP BY ROUTINE_TYPE;",
          validate: validateFnVsProcReto2,
        },
        {
          id: 'fvp-reto-3',
          number: 3,
          title: 'Reto 3: sp_total_cliente con parámetro OUT',
          description:
            'Creá sp_total_cliente(IN cli_id INT, OUT total DECIMAL(10,2)), invocalo con CALL sp_total_cliente(1, @total); y mostrá SELECT @total;.',
          starterSql: '-- Implementá la versión procedimiento con OUT\n',
          conceptualHint:
            'SELECT COALESCE(SUM(total), 0) INTO total FROM pedidos WHERE cliente_id = cli_id;',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE sp_total_cliente(IN cli_id INT, OUT total DECIMAL(10,2))\nBEGIN\n    SELECT COALESCE(SUM(total), 0) INTO total FROM pedidos WHERE cliente_id = cli_id;\nEND //\nDELIMITER ;\n\nCALL sp_total_cliente(1, @total);\nSELECT @total AS total_cliente;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE sp_total_cliente(IN cli_id INT, OUT total DECIMAL(10,2))\nBEGIN\n    SELECT COALESCE(SUM(total), 0) INTO total FROM pedidos WHERE cliente_id = cli_id;\nEND //\nDELIMITER ;\n\nCALL sp_total_cliente(1, @total);\nSELECT @total AS total_cliente;',
          validate: validateFnVsProcReto3,
        },
      ],
    },
  },
];

export function getStoredFunctionsLesson(
  key: StoredFunctionsLessonKey
): StoredFunctionsLessonMeta {
  return (
    STORED_FUNCTIONS_LESSONS.find((l) => l.key === key) ??
    STORED_FUNCTIONS_LESSONS[0]
  );
}
