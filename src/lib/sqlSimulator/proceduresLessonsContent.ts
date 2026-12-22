import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAlterProcReto1,
  validateAlterProcReto2,
  validateAlterProcReto3,
  validateCaseReto1,
  validateCaseReto2,
  validateCaseReto3,
  validateCreateProcReto1,
  validateCreateProcReto2,
  validateCreateProcReto3,
  validateDelimiterReto1,
  validateDelimiterReto2,
  validateDelimiterReto3,
  validateDropProcReto1,
  validateDropProcReto2,
  validateDropProcReto3,
  validateIfReto1,
  validateIfReto2,
  validateIfReto3,
  validateParamsReto1,
  validateParamsReto2,
  validateParamsReto3,
  validateProcIntroReto1,
  validateProcIntroReto2,
  validateProcIntroReto3,
  validateVariablesReto1,
  validateVariablesReto2,
  validateVariablesReto3,
  validateWhileReto1,
  validateWhileReto2,
  validateWhileReto3,
} from './proceduresValidators';

export type ProceduresLessonKey =
  | 'intro'
  | 'delimiter'
  | 'create-procedure'
  | 'parametros'
  | 'variables'
  | 'if'
  | 'case'
  | 'while'
  | 'alter-procedure'
  | 'drop-procedure';

export interface ProceduresLessonMeta {
  key: ProceduresLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const PROCEDURES_LESSONS: ProceduresLessonMeta[] = [
  {
    key: 'intro',
    path: '/campus/leccion-13-0',
    aliasPath: '/leccion-13-0',
    code: '13.0',
    title: 'Lección 13.0 · Introducción a procedimientos',
    subtitle: 'Qué son, por qué existen, ventajas, desventajas y primer CALL',
    headerBadge: 'Procedimientos Almacenados · Lección 13.0',
    config: {
      lessonHeaderLabel: 'Lección 13.0 · Introducción a procedimientos almacenados',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.0 completada',
      allowDml: true,
      defaultQuery: '-- Creá y ejecutá tu primer procedimiento almacenado\n',
      stepShortLabels: [
        'Qué son y por qué existen',
        'Ventajas y desventajas',
        'Inspección y limpieza',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_0_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_0_completed',
      nextLesson: {
        label: 'Ir a Lección 13.1 · DELIMITER',
        to: '/campus/leccion-13-1',
      },
      sections: [
        {
          id: 'proc-intro-que-es',
          number: '01',
          title: '¿Qué es un procedimiento almacenado y por qué existe?',
          summary:
            'Un procedimiento almacenado es un conjunto de sentencias SQL guardado en MySQL que se ejecuta con una sola llamada (CALL).',
          paragraphs: [
            'Pensalo como una receta que le entregás al cocinero: en lugar de dictarle los pasos cada vez que querés un plato, escribís la receta una vez y después simplemente pedís "prepará el plato número 3". MySQL guarda la receta y la ejecuta cuando se la pedís.',
            'Cuando una operación requiere varias consultas coordinadas (verificar stock, crear un pedido, actualizar inventario), enviarlas por separado desde la aplicación multiplica los viajes de red y dispersa la lógica. Con un procedimiento, la app hace una sola llamada CALL.',
          ],
          examples: [
            {
              label: 'Tu primer procedimiento almacenado',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\n\nDELIMITER ;\n\nCALL contar_productos();',
            },
          ],
        },
        {
          id: 'proc-intro-pros-cons',
          number: '02',
          title: 'Ventajas, desventajas y cuándo usarlos',
          summary:
            'Reducen tráfico de red y centralizan reglas de negocio, pero dificultan la depuración, la portabilidad y el versionado.',
          paragraphs: [
            'Ventajas principales: menor tráfico de red, reutilización entre distintas apps, seguridad (podés otorgar GRANT EXECUTE sin dar acceso directo a las tablas), mantenimiento centralizado y planes cacheados.',
            'Desventajas: depuración difícil (sin debugger integrado), menor portabilidad entre motores, mayor consumo de CPU/memoria en el servidor de BD, control de versiones menos directo y lógica dividida entre app y base de datos.',
            'Usalos en operaciones atómicas multitabla, acceso controlado a datos sensibles, lógica compartida entre servicios y procesos por lotes. Evitalos para consultas triviales (un SELECT simple con WHERE).',
          ],
          examples: [
            {
              label: 'Encapsular un resumen por categoría',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE resumen_categoria(IN cat_id INT)\nBEGIN\n    SELECT COUNT(*) AS total_productos, ROUND(AVG(precio), 2) AS precio_promedio\n    FROM productos\n    WHERE categoria_id = cat_id;\nEND //\n\nDELIMITER ;\n\nCALL resumen_categoria(6);',
            },
          ],
        },
        {
          id: 'proc-intro-listar',
          number: '03',
          title: 'Ver procedimientos existentes y limpieza',
          summary:
            'Usá SHOW PROCEDURE STATUS para listar, SHOW CREATE PROCEDURE para ver el código y DROP PROCEDURE IF EXISTS para eliminar.',
          paragraphs: [
            'En esta sección vamos a recorrer paso a paso: DELIMITER (13.1), CREATE PROCEDURE (13.2), Parámetros IN/OUT/INOUT (13.3), Variables (13.4), IF (13.5), CASE (13.6), WHILE (13.7), ALTER PROCEDURE (13.8) y DROP PROCEDURE (13.9).',
          ],
          examples: [
            {
              label: 'Listar y revisar la definición',
              sql: "DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\nSHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';\nSHOW CREATE PROCEDURE contar_productos;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'proc-intro-reto-1',
          number: 1,
          title: 'Reto 1: Crear contar_productos()',
          description:
            'Creá el procedimiento contar_productos() que devuelva SELECT COUNT(*) AS total_productos FROM productos; usando DELIMITER //.',
          starterSql: 'DELIMITER //\n\n-- Definí contar_productos()\n\nDELIMITER ;\n',
          conceptualHint:
            'CREATE PROCEDURE contar_productos() BEGIN SELECT COUNT(*) AS total_productos FROM productos; END //',
          structureSkeleton:
            'DELIMITER //\n\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM ___;\nEND //\n\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\n\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\n\nDELIMITER ;',
          validate: validateProcIntroReto1,
        },
        {
          id: 'proc-intro-reto-2',
          number: 2,
          title: 'Reto 2: Ejecutar el procedimiento con CALL',
          description:
            'Creá contar_productos() y luego llamalo con CALL contar_productos();.',
          starterSql:
            'DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\n-- Llamalo con CALL\n',
          conceptualHint: 'Agregá CALL contar_productos(); al final.',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\nCALL ___();',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\nCALL contar_productos();',
          validate: validateProcIntroReto2,
        },
        {
          id: 'proc-intro-reto-3',
          number: 3,
          title: 'Reto 3: Listar los procedimientos guardados',
          description:
            "Creá contar_productos() y listá los procedimientos de la base con SHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';.",
          starterSql:
            'DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\n-- Listá los procedimientos\n',
          conceptualHint:
            "Ejecutá SHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\nSHOW PROCEDURE STATUS WHERE Db = '___';",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE contar_productos()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\nEND //\nDELIMITER ;\n\nSHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';",
          validate: validateProcIntroReto3,
        },
      ],
    },
  },
  {
    key: 'delimiter',
    path: '/campus/leccion-13-1',
    aliasPath: '/leccion-13-1',
    code: '13.1',
    title: 'Lección 13.1 · DELIMITER',
    subtitle: 'Cambiar el terminador de sentencia, // vs $$, y múltiples procedimientos',
    headerBadge: 'Procedimientos Almacenados · Lección 13.1',
    config: {
      lessonHeaderLabel: 'Lección 13.1 · DELIMITER',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.1 completada',
      allowDml: true,
      defaultQuery: '-- Practicá definir procedimientos con DELIMITER // y DELIMITER $$\n',
      stepShortLabels: [
        'Por qué se necesita',
        'Comando del cliente',
        'Múltiples procedimientos',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_1_completed',
      nextLesson: {
        label: 'Ir a Lección 13.2 · CREATE PROCEDURE',
        to: '/campus/leccion-13-2',
      },
      sections: [
        {
          id: 'delim-problema',
          number: '01',
          title: 'El problema del punto y coma y la solución',
          summary:
            'El cuerpo de un procedimiento contiene varios ; internos; DELIMITER cambia temporalmente el carácter de fin de sentencia.',
          paragraphs: [
            'Por defecto el cliente MySQL envía la sentencia al encontrar el primer ;. Sin cambiar el delimitador, corta el CREATE PROCEDURE por la mitad y lanza un error de sintaxis.',
            'Cambiando a DELIMITER // antes de definir el procedimiento y restaurando DELIMITER ; al final, MySQL solo envía el bloque completo cuando encuentra //.',
          ],
          examples: [
            {
              label: 'Ejemplo correcto con DELIMITER //',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE test_delim()\nBEGIN\n    SELECT 1 AS primero;\n    SELECT 2 AS segundo;\nEND //\n\nDELIMITER ;\n\nCALL test_delim();',
            },
          ],
        },
        {
          id: 'delim-cliente',
          number: '02',
          title: 'Es un comando del cliente y delimitadores comunes',
          summary:
            'DELIMITER no es SQL sino una directiva del cliente (mysql, Workbench, DBeaver). Los más usados son //, $$ y ;;.',
          paragraphs: [
            'Reglas importantes: siempre restaurá DELIMITER ; al final, no pongas punto y coma entre END y // (escribí END //, no END ; //) y evitá usar caracteres como |, # o -- que chocan con operadores o comentarios.',
          ],
          examples: [
            {
              label: 'Usando DELIMITER $$ con parámetro',
              sql: 'DELIMITER $$\n\nCREATE PROCEDURE productos_por_categoria(IN cat_id INT)\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE categoria_id = cat_id\n    ORDER BY precio DESC;\nEND $$\n\nDELIMITER ;\n\nCALL productos_por_categoria(6);',
            },
          ],
        },
        {
          id: 'delim-multi',
          number: '03',
          title: 'Múltiples procedimientos en un solo bloque',
          summary:
            'No hace falta cambiar el delimitador para cada procedimiento: un solo par envuelve todo el script.',
          paragraphs: [
            'En scripts de migración o inicialización, es estándar poner DELIMITER // al inicio, declarar todos los procedimientos terminados en END // y cerrar con un único DELIMITER ; al final.',
          ],
          examples: [
            {
              label: 'Dos procedimientos en el mismo bloque',
              sql: "DELIMITER //\n\nCREATE PROCEDURE proc_a()\nBEGIN\n    SELECT 'Procedimiento A' AS mensaje;\nEND //\n\nCREATE PROCEDURE proc_b()\nBEGIN\n    SELECT 'Procedimiento B' AS mensaje;\nEND //\n\nDELIMITER ;\n\nSHOW PROCEDURE STATUS WHERE Db = 'tienda_mysql';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'delim-reto-1',
          number: 1,
          title: 'Reto 1: Crear test_delim con dos SELECT',
          description:
            'Usá DELIMITER // y restaurá DELIMITER ; para crear test_delim() con SELECT 1; y SELECT 2; dentro de BEGIN...END.',
          starterSql: '-- Usá DELIMITER // ... END // DELIMITER ;\n',
          conceptualHint:
            'DELIMITER // CREATE PROCEDURE test_delim() BEGIN SELECT 1; SELECT 2; END // DELIMITER ;',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE test_delim()\nBEGIN\n    SELECT 1;\n    SELECT 2;\nEND //\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE test_delim()\nBEGIN\n    SELECT 1;\n    SELECT 2;\nEND //\nDELIMITER ;',
          validate: validateDelimiterReto1,
        },
        {
          id: 'delim-reto-2',
          number: 2,
          title: 'Reto 2: Usar DELIMITER $$',
          description:
            'Usá DELIMITER $$ para crear productos_por_categoria(IN cat_id INT) que devuelva nombre y precio filtrando por categoria_id = cat_id.',
          starterSql: 'DELIMITER $$\n\n-- Creá productos_por_categoria\n\nDELIMITER ;\n',
          conceptualHint:
            'Terminá el procedimiento con END $$ y luego restaurá DELIMITER ;',
          structureSkeleton:
            'DELIMITER $$\nCREATE PROCEDURE productos_por_categoria(IN cat_id INT)\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE categoria_id = cat_id;\nEND $$\nDELIMITER ;',
          solutionSql:
            'DELIMITER $$\nCREATE PROCEDURE productos_por_categoria(IN cat_id INT)\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE categoria_id = cat_id;\nEND $$\nDELIMITER ;',
          validate: validateDelimiterReto2,
        },
        {
          id: 'delim-reto-3',
          number: 3,
          title: 'Reto 3: Dos procedimientos en un bloque',
          description:
            'Definí proc_a() y proc_b() dentro de un único par DELIMITER // ... DELIMITER ;.',
          starterSql: 'DELIMITER //\n\n-- Definí proc_a y proc_b\n\nDELIMITER ;\n',
          conceptualHint: 'Cada procedimiento termina con END //.',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE proc_a()\nBEGIN\n    SELECT 'A';\nEND //\nCREATE PROCEDURE proc_b()\nBEGIN\n    SELECT 'B';\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE proc_a()\nBEGIN\n    SELECT 'A';\nEND //\nCREATE PROCEDURE proc_b()\nBEGIN\n    SELECT 'B';\nEND //\nDELIMITER ;",
          validate: validateDelimiterReto3,
        },
      ],
    },
  },
  {
    key: 'create-procedure',
    path: '/campus/leccion-13-2',
    aliasPath: '/leccion-13-2',
    code: '13.2',
    title: 'Lección 13.2 · CREATE PROCEDURE',
    subtitle: 'BEGIN...END, características, bloques anidados e information_schema.ROUTINES',
    headerBadge: 'Procedimientos Almacenados · Lección 13.2',
    config: {
      lessonHeaderLabel: 'Lección 13.2 · CREATE PROCEDURE',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.2 completada',
      allowDml: true,
      defaultQuery: '-- Definí procedimientos completos con características opcionales\n',
      stepShortLabels: [
        'Sintaxis y características',
        'Lógica y bloques',
        'Metadatos y nombres',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_2_completed',
      nextLesson: {
        label: 'Ir a Lección 13.3 · Parámetros',
        to: '/campus/leccion-13-3',
      },
      sections: [
        {
          id: 'cproc-sintaxis',
          number: '01',
          title: 'Sintaxis, BEGIN...END y características opcionales',
          summary:
            'El nombre del procedimiento debe ser único (MySQL no soporta sobrecarga). Podés documentarlo con COMMENT, DETERMINISTIC y SQL SECURITY.',
          paragraphs: [
            'SQL SECURITY DEFINER (por defecto) ejecuta el procedimiento con permisos de quien lo creó; SQL SECURITY INVOKER usa los permisos de quien lo llama.',
            'DETERMINISTIC indica que siempre devuelve el mismo resultado para las mismas entradas. COMMENT guarda una descripción visible en information_schema.ROUTINES.',
          ],
          examples: [
            {
              label: 'Procedimiento con COMMENT y SQL SECURITY',
              sql: "DELIMITER //\n\nCREATE PROCEDURE obtener_productos_stock()\nCOMMENT 'Lista productos con stock disponible'\nREADS SQL DATA\nSQL SECURITY DEFINER\nBEGIN\n    SELECT id, nombre, precio, stock\n    FROM productos\n    WHERE stock > 0\n    ORDER BY nombre;\nEND //\n\nDELIMITER ;\n\nCALL obtener_productos_stock();",
            },
          ],
        },
        {
          id: 'cproc-bloques',
          number: '02',
          title: 'Múltiples sentencias y bloques BEGIN...END anidados',
          summary:
            'Cada SELECT dentro del cuerpo genera un conjunto de resultados, y podés anidar bloques BEGIN...END para aislar variables locales.',
          paragraphs: [
            'Las variables declaradas dentro de un bloque BEGIN...END interno solo son visibles dentro de ese bloque. En este ejemplo también vemos cómo usar DECLARE y SELECT ... INTO juntos.',
          ],
          examples: [
            {
              label: 'Bloques anidados con ámbitos separados',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE ejemplo_bloques()\nBEGIN\n    DECLARE x INT DEFAULT 10;\n    BEGIN\n        DECLARE y INT DEFAULT 20;\n        SELECT x + y AS suma;\n    END;\nEND //\n\nDELIMITER ;\n\nCALL ejemplo_bloques();',
            },
          ],
        },
        {
          id: 'cproc-meta',
          number: '03',
          title: 'Convenciones y verificación en information_schema.ROUTINES',
          summary:
            'Se recomienda el prefijo sp_, estilo snake_case y nombres de acción (verbo + sustantivo).',
          paragraphs: [
            'Podés consultar los metadatos exactos de cualquier procedimiento en information_schema.ROUTINES o ver su código completo con SHOW CREATE PROCEDURE.',
          ],
          examples: [
            {
              label: 'Consultar information_schema.ROUTINES',
              sql: "DELIMITER //\nCREATE PROCEDURE sp_total_clientes()\nCOMMENT 'Devuelve cantidad de clientes'\nBEGIN\n    SELECT COUNT(*) AS total_clientes FROM clientes;\nEND //\nDELIMITER ;\n\nSELECT ROUTINE_NAME, ROUTINE_TYPE, ROUTINE_COMMENT\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'cproc-reto-1',
          number: 1,
          title: 'Reto 1: Procedimiento documentado con COMMENT',
          description:
            'Creá obtener_productos_stock() con un COMMENT descriptivo que devuelva id, nombre, precio y stock de productos con stock > 0.',
          starterSql: 'DELIMITER //\n\n-- Agregá COMMENT antes de BEGIN\n\nDELIMITER ;\n',
          conceptualHint:
            "CREATE PROCEDURE obtener_productos_stock() COMMENT 'Lista productos con stock' BEGIN SELECT ... END //",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE obtener_productos_stock()\nCOMMENT '___'\nBEGIN\n    SELECT id, nombre, precio, stock FROM productos WHERE stock > 0;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE obtener_productos_stock()\nCOMMENT 'Lista productos con stock disponible'\nBEGIN\n    SELECT id, nombre, precio, stock FROM productos WHERE stock > 0;\nEND //\nDELIMITER ;",
          validate: validateCreateProcReto1,
        },
        {
          id: 'cproc-reto-2',
          number: 2,
          title: 'Reto 2: Procedimiento resumen_tienda con varios SELECT',
          description:
            'Creá resumen_tienda() que incluya al menos 2 sentencias SELECT (por ejemplo COUNT(*) de productos, clientes y pedidos).',
          starterSql: 'DELIMITER //\n\n-- Definí resumen_tienda()\n\nDELIMITER ;\n',
          conceptualHint:
            'Poné SELECT COUNT(*) FROM productos; SELECT COUNT(*) FROM clientes; dentro de BEGIN...END.',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE resumen_tienda()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\n    SELECT COUNT(*) AS total_clientes FROM clientes;\n    SELECT COUNT(*) AS total_pedidos FROM pedidos;\nEND //\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE resumen_tienda()\nBEGIN\n    SELECT COUNT(*) AS total_productos FROM productos;\n    SELECT COUNT(*) AS total_clientes FROM clientes;\n    SELECT COUNT(*) AS total_pedidos FROM pedidos;\nEND //\nDELIMITER ;',
          validate: validateCreateProcReto2,
        },
        {
          id: 'cproc-reto-3',
          number: 3,
          title: 'Reto 3: Consultar information_schema.ROUTINES',
          description:
            "Creá un procedimiento y listá ROUTINE_NAME y ROUTINE_TYPE desde information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'tienda_mysql'.",
          starterSql:
            "DELIMITER //\nCREATE PROCEDURE sp_demo()\nBEGIN\n    SELECT COUNT(*) AS n FROM categorias;\nEND //\nDELIMITER ;\n\n-- Consultá information_schema.ROUTINES\n",
          conceptualHint:
            "SELECT ROUTINE_NAME, ROUTINE_TYPE FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'tienda_mysql';",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE sp_demo()\nBEGIN\n    SELECT COUNT(*) AS n FROM categorias;\nEND //\nDELIMITER ;\n\nSELECT ROUTINE_NAME, ROUTINE_TYPE\nFROM information_schema.___\nWHERE ROUTINE_SCHEMA = 'tienda_mysql';",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE sp_demo()\nBEGIN\n    SELECT COUNT(*) AS n FROM categorias;\nEND //\nDELIMITER ;\n\nSELECT ROUTINE_NAME, ROUTINE_TYPE\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql';",
          validate: validateCreateProcReto3,
        },
      ],
    },
  },
  {
    key: 'parametros',
    path: '/campus/leccion-13-3',
    aliasPath: '/leccion-13-3',
    code: '13.3',
    title: 'Lección 13.3 · Parámetros IN, OUT e INOUT',
    subtitle: 'Entrada por valor, salidas múltiples y parámetros bidireccionales',
    headerBadge: 'Procedimientos Almacenados · Lección 13.3',
    config: {
      lessonHeaderLabel: 'Lección 13.3 · Parámetros',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.3 completada',
      allowDml: true,
      defaultQuery: '-- Practicá pasar y recibir valores con IN, OUT e INOUT\n',
      stepShortLabels: [
        'Parámetro IN',
        'Parámetro OUT',
        'Parámetro INOUT',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_3_completed',
      nextLesson: {
        label: 'Ir a Lección 13.4 · Variables',
        to: '/campus/leccion-13-4',
      },
      sections: [
        {
          id: 'params-in',
          number: '01',
          title: 'Parámetro IN (entrada)',
          summary:
            'IN es el modo por defecto: recibe una copia del valor y cualquier cambio interno no afecta al llamador.',
          paragraphs: [
            'Aunque podés omitir la palabra IN, escribirla explícitamente mejora muchísimo la lectura cuando el procedimiento mezcla entradas y salidas.',
          ],
          examples: [
            {
              label: 'Búsqueda dinámica con IN',
              sql: "DELIMITER //\n\nCREATE PROCEDURE buscar_productos(IN texto VARCHAR(100))\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE nombre LIKE CONCAT('%', texto, '%')\n    ORDER BY precio;\nEND //\n\nDELIMITER ;\n\nCALL buscar_productos('Samsung');",
            },
          ],
        },
        {
          id: 'params-out',
          number: '02',
          title: 'Parámetro OUT (salida) y múltiples salidas',
          summary:
            'OUT siempre empieza en NULL dentro del procedimiento y devuelve el valor asignado en una variable de sesión (@).',
          paragraphs: [
            'A diferencia de una función (que solo devuelve un valor), un procedimiento puede tener varios parámetros OUT para devolver estadísticas completas en una sola llamada.',
          ],
          examples: [
            {
              label: 'Múltiples parámetros OUT',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE estadisticas_categoria(\n    IN cat_id INT,\n    OUT total_prod INT,\n    OUT precio_min DECIMAL(10,2),\n    OUT precio_max DECIMAL(10,2),\n    OUT precio_medio DECIMAL(10,2)\n)\nBEGIN\n    SELECT COUNT(*), MIN(precio), MAX(precio), ROUND(AVG(precio), 2)\n    INTO total_prod, precio_min, precio_max, precio_medio\n    FROM productos\n    WHERE categoria_id = cat_id;\nEND //\n\nDELIMITER ;\n\nCALL estadisticas_categoria(6, @total, @min, @max, @avg);\nSELECT @total AS productos, @min AS minimo, @max AS maximo, @avg AS promedio;',
            },
          ],
        },
        {
          id: 'params-inout',
          number: '03',
          title: 'Parámetro INOUT (bidireccional)',
          summary:
            'INOUT recibe el valor actual de la variable @, permite modificarlo y devuelve el nuevo valor en la misma variable.',
          paragraphs: [
            'Error común: olvidar el prefijo @ al pasar un OUT o INOUT en CALL provoca ERROR 1414 porque MySQL necesita una variable donde escribir el resultado.',
          ],
          examples: [
            {
              label: 'Aplicar descuento con INOUT',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE aplicar_descuento(INOUT precio DECIMAL(10,2), IN porcentaje INT)\nBEGIN\n    SET precio = ROUND(precio - (precio * porcentaje / 100), 2);\nEND //\n\nDELIMITER ;\n\nSET @mi_precio = 1299.99;\nCALL aplicar_descuento(@mi_precio, 15);\nSELECT @mi_precio AS precio_con_descuento;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'params-reto-1',
          number: 1,
          title: 'Reto 1: Buscar productos con parámetro IN',
          description:
            "Creá buscar_productos(IN texto VARCHAR(100)) que muestre nombre y precio de productos cuyo nombre contenga texto (LIKE CONCAT('%', texto, '%')).",
          starterSql: 'DELIMITER //\n\n-- Definí buscar_productos\n\nDELIMITER ;\n',
          conceptualHint:
            "Usá WHERE nombre LIKE CONCAT('%', texto, '%').",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE buscar_productos(IN texto VARCHAR(100))\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE nombre LIKE CONCAT('%', ___, '%');\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE buscar_productos(IN texto VARCHAR(100))\nBEGIN\n    SELECT nombre, precio\n    FROM productos\n    WHERE nombre LIKE CONCAT('%', texto, '%');\nEND //\nDELIMITER ;",
          validate: validateParamsReto1,
        },
        {
          id: 'params-reto-2',
          number: 2,
          title: 'Reto 2: Devolver conteo con OUT',
          description:
            'Creá contar_por_categoria(IN cat_id INT, OUT total INT), llamalo con CALL contar_por_categoria(6, @total); y mostrá SELECT @total AS total_electronica;.',
          starterSql: 'DELIMITER //\n\n-- Usá SELECT COUNT(*) INTO total\n\nDELIMITER ;\n',
          conceptualHint:
            'Recordá usar el prefijo @ en @total dentro del CALL.',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE contar_por_categoria(IN cat_id INT, OUT total INT)\nBEGIN\n    SELECT COUNT(*) INTO total FROM productos WHERE categoria_id = cat_id;\nEND //\nDELIMITER ;\n\nCALL contar_por_categoria(6, @total);\nSELECT @total AS total_electronica;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE contar_por_categoria(IN cat_id INT, OUT total INT)\nBEGIN\n    SELECT COUNT(*) INTO total FROM productos WHERE categoria_id = cat_id;\nEND //\nDELIMITER ;\n\nCALL contar_por_categoria(6, @total);\nSELECT @total AS total_electronica;',
          validate: validateParamsReto2,
        },
        {
          id: 'params-reto-3',
          number: 3,
          title: 'Reto 3: Modificar un valor con INOUT',
          description:
            'Creá aplicar_descuento(INOUT precio DECIMAL(10,2), IN porcentaje INT), asigná SET @mi_precio = 1000;, ejecutá CALL aplicar_descuento(@mi_precio, 15); y consultá @mi_precio.',
          starterSql: 'DELIMITER //\n\n-- Definí aplicar_descuento con INOUT\n\nDELIMITER ;\n',
          conceptualHint:
            'SET precio = precio - (precio * porcentaje / 100);',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE aplicar_descuento(INOUT precio DECIMAL(10,2), IN porcentaje INT)\nBEGIN\n    SET precio = precio - (precio * porcentaje / 100);\nEND //\nDELIMITER ;\n\nSET @mi_precio = 1000;\nCALL aplicar_descuento(@mi_precio, 15);\nSELECT @mi_precio AS precio_final;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE aplicar_descuento(INOUT precio DECIMAL(10,2), IN porcentaje INT)\nBEGIN\n    SET precio = precio - (precio * porcentaje / 100);\nEND //\nDELIMITER ;\n\nSET @mi_precio = 1000;\nCALL aplicar_descuento(@mi_precio, 15);\nSELECT @mi_precio AS precio_final;',
          validate: validateParamsReto3,
        },
      ],
    },
  },
  {
    key: 'variables',
    path: '/campus/leccion-13-4',
    aliasPath: '/leccion-13-4',
    code: '13.4',
    title: 'Lección 13.4 · Variables',
    subtitle: 'Variables locales con DECLARE, SET, SELECT INTO y variables de sesión @',
    headerBadge: 'Procedimientos Almacenados · Lección 13.4',
    config: {
      lessonHeaderLabel: 'Lección 13.4 · Variables',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.4 completada',
      allowDml: true,
      defaultQuery: '-- Probá DECLARE, SET, SELECT INTO y variables @ de sesión\n',
      stepShortLabels: [
        'DECLARE y SET',
        'SELECT INTO',
        'Locales vs @sesión',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_4_completed',
      nextLesson: {
        label: 'Ir a Lección 13.5 · Sentencia IF',
        to: '/campus/leccion-13-5',
      },
      sections: [
        {
          id: 'vars-declare',
          number: '01',
          title: 'Variables locales con DECLARE y asignación con SET',
          summary:
            'Las variables locales existen solo dentro de su bloque BEGIN...END y siempre deben declararse al principio.',
          paragraphs: [
            'Podés declarar varias variables del mismo tipo en una sola línea (DECLARE x, y, z INT DEFAULT 0;). Si omitís DEFAULT, empiezan como NULL.',
          ],
          examples: [
            {
              label: 'Declarar y asignar con SET',
              sql: "DELIMITER //\n\nCREATE PROCEDURE ejemplo_variables()\nBEGIN\n    DECLARE nombre VARCHAR(100);\n    DECLARE precio DECIMAL(10,2) DEFAULT 0.00;\n    DECLARE cantidad INT DEFAULT 2;\n    SET nombre = 'Producto de prueba';\n    SET precio = 99.99;\n    SELECT nombre, precio, cantidad, precio * cantidad AS total;\nEND //\n\nDELIMITER ;\n\nCALL ejemplo_variables();",
            },
          ],
        },
        {
          id: 'vars-into',
          number: '02',
          title: 'Cargar datos con SELECT ... INTO',
          summary:
            'SELECT INTO guarda el resultado de una consulta de 1 fila dentro de variables locales.',
          paragraphs: [
            'Si la consulta devuelve 0 filas, las variables quedan en NULL. Si devuelve más de 1 fila, MySQL lanza ERROR 1172 (Result consisted of more than one row).',
          ],
          examples: [
            {
              label: 'Calcular valor de inventario con SELECT INTO',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE info_producto(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_precio DECIMAL(10,2);\n    DECLARE v_stock INT;\n    SELECT nombre, precio, stock\n    INTO v_nombre, v_precio, v_stock\n    FROM productos\n    WHERE id = prod_id;\n    SELECT v_nombre AS producto, v_precio AS precio, v_stock AS stock, ROUND(v_precio * v_stock, 2) AS valor_inventario;\nEND //\n\nDELIMITER ;\n\nCALL info_producto(1);',
            },
          ],
        },
        {
          id: 'vars-session',
          number: '03',
          title: 'Variables locales vs variables de sesión (@)',
          summary:
            'Las variables con prefijo @ no requieren DECLARE y persisten durante toda la conexión.',
          paragraphs: [
            'Usá variables locales (DECLARE) para la lógica interna de tus procedimientos y reservá las @ para comunicarte con el exterior (parámetros OUT o guardar resultados entre consultas).',
          ],
          examples: [
            {
              label: 'Asignar variable de sesión desde una consulta',
              sql: 'SELECT @max_precio := MAX(precio) FROM productos;\nSELECT @max_precio AS precio_mas_alto;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'vars-reto-1',
          number: 1,
          title: 'Reto 1: Declarar variables locales con DEFAULT',
          description:
            'Creá ejemplo_variables() declarando al menos una variable con DECLARE ... DEFAULT ..., asignale un valor con SET y devolvela con SELECT.',
          starterSql: 'DELIMITER //\n\n-- Usá DECLARE ... DEFAULT y SET\n\nDELIMITER ;\n',
          conceptualHint:
            "DECLARE precio DECIMAL(10,2) DEFAULT 99.99; SET precio = 120; SELECT precio;",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE ejemplo_variables()\nBEGIN\n    DECLARE nombre VARCHAR(100) DEFAULT 'Demo';\n    DECLARE precio DECIMAL(10,2) DEFAULT 0.00;\n    SET precio = 99.99;\n    SELECT nombre, precio;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE ejemplo_variables()\nBEGIN\n    DECLARE nombre VARCHAR(100) DEFAULT 'Demo';\n    DECLARE precio DECIMAL(10,2) DEFAULT 0.00;\n    SET precio = 99.99;\n    SELECT nombre, precio;\nEND //\nDELIMITER ;",
          validate: validateVariablesReto1,
        },
        {
          id: 'vars-reto-2',
          number: 2,
          title: 'Reto 2: info_producto con SELECT INTO',
          description:
            'Creá info_producto(IN prod_id INT) usando SELECT ... INTO para cargar nombre, precio y stock, y devolvé v_precio * v_stock AS valor_inventario.',
          starterSql: 'DELIMITER //\n\n-- Usá SELECT nombre, precio, stock INTO ...\n\nDELIMITER ;\n',
          conceptualHint:
            'SELECT v_nombre AS producto, v_precio AS precio, v_stock AS stock, v_precio * v_stock AS valor_inventario;',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE info_producto(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_precio DECIMAL(10,2);\n    DECLARE v_stock INT;\n    SELECT nombre, precio, stock INTO v_nombre, v_precio, v_stock FROM productos WHERE id = prod_id;\n    SELECT v_nombre AS producto, v_precio AS precio, v_stock AS stock, ROUND(v_precio * v_stock, 2) AS valor_inventario;\nEND //\nDELIMITER ;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE info_producto(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_precio DECIMAL(10,2);\n    DECLARE v_stock INT;\n    SELECT nombre, precio, stock INTO v_nombre, v_precio, v_stock FROM productos WHERE id = prod_id;\n    SELECT v_nombre AS producto, v_precio AS precio, v_stock AS stock, ROUND(v_precio * v_stock, 2) AS valor_inventario;\nEND //\nDELIMITER ;',
          validate: validateVariablesReto2,
        },
        {
          id: 'vars-reto-3',
          number: 3,
          title: 'Reto 3: Guardar MAX(precio) en @max_precio',
          description:
            'Usá SELECT @max_precio := MAX(precio) FROM productos; y luego consultá SELECT @max_precio AS precio_maximo;.',
          starterSql: '-- Usá el operador := con @max_precio\n',
          conceptualHint: 'SELECT @max_precio := MAX(precio) FROM productos;',
          structureSkeleton:
            'SELECT @max_precio := MAX(precio) FROM productos;\nSELECT @max_precio AS precio_maximo;',
          solutionSql:
            'SELECT @max_precio := MAX(precio) FROM productos;\nSELECT @max_precio AS precio_maximo;',
          validate: validateVariablesReto3,
        },
      ],
    },
  },
  {
    key: 'if',
    path: '/campus/leccion-13-5',
    aliasPath: '/leccion-13-5',
    code: '13.5',
    title: 'Lección 13.5 · Sentencia IF',
    subtitle: 'IF, IF...ELSE, IF...ELSEIF...ELSE, IF anidados y validaciones',
    headerBadge: 'Procedimientos Almacenados · Lección 13.5',
    config: {
      lessonHeaderLabel: 'Lección 13.5 · Sentencia IF',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.5 completada',
      allowDml: true,
      defaultQuery: '-- Tomá decisiones dentro de tus procedimientos con IF\n',
      stepShortLabels: [
        'IF y IF...ELSE',
        'ELSEIF y orden',
        'IF anidado y validación',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_5_completed',
      nextLesson: {
        label: 'Ir a Lección 13.6 · Sentencia CASE',
        to: '/campus/leccion-13-6',
      },
      sections: [
        {
          id: 'if-basico',
          number: '01',
          title: 'IF simple e IF...ELSE',
          summary:
            'La sentencia IF ... THEN ... ELSE ... END IF controla qué bloque de sentencias se ejecuta (no confundir con la función IF() de SELECT).',
          paragraphs: [
            'Incluir siempre un ELSE garantiza que el procedimiento produzca una respuesta clara en todos los casos, incluso si una variable viene en NULL.',
          ],
          examples: [
            {
              label: 'Clasificar precio con IF...ELSE',
              sql: "DELIMITER //\n\nCREATE PROCEDURE clasificar_precio(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_precio DECIMAL(10,2);\n    SELECT nombre, precio INTO v_nombre, v_precio FROM productos WHERE id = prod_id;\n    IF v_precio > 500 THEN\n        SELECT v_nombre AS producto, v_precio AS precio, 'Premium' AS categoria;\n    ELSE\n        SELECT v_nombre AS producto, v_precio AS precio, 'Estándar' AS categoria;\n    END IF;\nEND //\n\nDELIMITER ;\n\nCALL clasificar_precio(1);",
            },
          ],
        },
        {
          id: 'if-elseif',
          number: '02',
          title: 'IF...ELSEIF...ELSE y orden de condiciones',
          summary:
            'MySQL evalúa las condiciones de arriba hacia abajo y ejecuta solo la primera que resulte verdadera.',
          paragraphs: [
            'Siempre ordená los rangos de la condición más restrictiva a la más amplia: por ejemplo, verificá v_stock < 20 antes que v_stock < 50.',
          ],
          examples: [
            {
              label: 'Clasificar nivel de stock',
              sql: "DELIMITER //\n\nCREATE PROCEDURE nivel_stock(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_stock INT;\n    DECLARE v_nivel VARCHAR(20);\n    SELECT nombre, stock INTO v_nombre, v_stock FROM productos WHERE id = prod_id;\n    IF v_stock = 0 THEN\n        SET v_nivel = 'Agotado';\n    ELSEIF v_stock < 20 THEN\n        SET v_nivel = 'Bajo';\n    ELSEIF v_stock < 50 THEN\n        SET v_nivel = 'Normal';\n    ELSE\n        SET v_nivel = 'Alto';\n    END IF;\n    SELECT v_nombre AS producto, v_stock AS stock, v_nivel AS nivel;\nEND //\n\nDELIMITER ;\n\nCALL nivel_stock(1);",
            },
          ],
        },
        {
          id: 'if-validacion',
          number: '03',
          title: 'Patrón de validación con IF y salidas OUT',
          summary:
            'Usar "validar primero, ejecutar después" con parámetros OUT devuelve mensajes precisos ante cada caso de error.',
          paragraphs: [
            'Recordá que cualquier comparación con NULL devuelve NULL (tratado como FALSE). Para comprobar ausencia de valor, usá siempre IS NULL.',
          ],
          examples: [
            {
              label: 'Validar stock disponible',
              sql: "DELIMITER //\n\nCREATE PROCEDURE validar_stock(\n    IN p_producto_id INT,\n    IN p_cantidad INT,\n    OUT p_valido BOOLEAN,\n    OUT p_mensaje VARCHAR(200)\n)\nBEGIN\n    DECLARE v_stock INT;\n    SET p_valido = FALSE;\n    SELECT stock INTO v_stock FROM productos WHERE id = p_producto_id;\n    IF v_stock IS NULL THEN\n        SET p_mensaje = 'Producto no encontrado';\n    ELSEIF v_stock < p_cantidad THEN\n        SET p_mensaje = CONCAT('Stock insuficiente. Disponible: ', v_stock);\n    ELSE\n        SET p_valido = TRUE;\n        SET p_mensaje = 'Pedido válido';\n    END IF;\nEND //\n\nDELIMITER ;\n\nCALL validar_stock(1, 2, @valido, @msg);\nSELECT @valido AS valido, @msg AS mensaje;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'if-reto-1',
          number: 1,
          title: 'Reto 1: Clasificar precio con IF...ELSE',
          description:
            "Creá clasificar_precio(IN prod_id INT) que devuelva categoria = 'Premium' si precio > 500 y 'Estándar' en caso contrario.",
          starterSql: 'DELIMITER //\n\n-- Usá IF v_precio > 500 THEN ... ELSE ... END IF;\n\nDELIMITER ;\n',
          conceptualHint:
            "El simulador probará CALL clasificar_precio(1) ('Premium') y CALL clasificar_precio(11) ('Estándar').",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE clasificar_precio(IN prod_id INT)\nBEGIN\n    DECLARE v_precio DECIMAL(10,2);\n    SELECT precio INTO v_precio FROM productos WHERE id = prod_id;\n    IF v_precio > 500 THEN\n        SELECT 'Premium' AS categoria;\n    ELSE\n        SELECT 'Estándar' AS categoria;\n    END IF;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE clasificar_precio(IN prod_id INT)\nBEGIN\n    DECLARE v_precio DECIMAL(10,2);\n    SELECT precio INTO v_precio FROM productos WHERE id = prod_id;\n    IF v_precio > 500 THEN\n        SELECT 'Premium' AS categoria;\n    ELSE\n        SELECT 'Estándar' AS categoria;\n    END IF;\nEND //\nDELIMITER ;",
          validate: validateIfReto1,
        },
        {
          id: 'if-reto-2',
          number: 2,
          title: 'Reto 2: Clasificar stock con ELSEIF',
          description:
            'Creá nivel_stock(IN prod_id INT) usando ELSEIF para devolver las columnas producto, stock y nivel.',
          starterSql: 'DELIMITER //\n\n-- Usá IF ... ELSEIF ... ELSE ... END IF;\n\nDELIMITER ;\n',
          conceptualHint:
            'Asigná v_nivel con SET y devolvé SELECT v_nombre AS producto, v_stock AS stock, v_nivel AS nivel;',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE nivel_stock(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_stock INT;\n    DECLARE v_nivel VARCHAR(20);\n    SELECT nombre, stock INTO v_nombre, v_stock FROM productos WHERE id = prod_id;\n    IF v_stock = 0 THEN\n        SET v_nivel = 'Agotado';\n    ELSEIF v_stock < 20 THEN\n        SET v_nivel = 'Bajo';\n    ELSE\n        SET v_nivel = 'Alto';\n    END IF;\n    SELECT v_nombre AS producto, v_stock AS stock, v_nivel AS nivel;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE nivel_stock(IN prod_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_stock INT;\n    DECLARE v_nivel VARCHAR(20);\n    SELECT nombre, stock INTO v_nombre, v_stock FROM productos WHERE id = prod_id;\n    IF v_stock = 0 THEN\n        SET v_nivel = 'Agotado';\n    ELSEIF v_stock < 20 THEN\n        SET v_nivel = 'Bajo';\n    ELSE\n        SET v_nivel = 'Alto';\n    END IF;\n    SELECT v_nombre AS producto, v_stock AS stock, v_nivel AS nivel;\nEND //\nDELIMITER ;",
          validate: validateIfReto2,
        },
        {
          id: 'if-reto-3',
          number: 3,
          title: 'Reto 3: Validar stock con parámetros OUT',
          description:
            'Creá validar_stock(IN p_producto_id INT, IN p_cantidad INT, OUT p_valido BOOLEAN, OUT p_mensaje VARCHAR(200)) y llamalo con CALL validar_stock(1, 2, @valido, @msg);.',
          starterSql: 'DELIMITER //\n\n-- Devolvé p_valido y p_mensaje\n\nDELIMITER ;\n',
          conceptualHint:
            'Usá IF v_stock < p_cantidad THEN ... ELSE SET p_valido = TRUE; END IF;',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE validar_stock(IN p_producto_id INT, IN p_cantidad INT, OUT p_valido BOOLEAN, OUT p_mensaje VARCHAR(200))\nBEGIN\n    DECLARE v_stock INT;\n    SELECT stock INTO v_stock FROM productos WHERE id = p_producto_id;\n    IF v_stock >= p_cantidad THEN\n        SET p_valido = TRUE;\n        SET p_mensaje = 'OK';\n    ELSE\n        SET p_valido = FALSE;\n        SET p_mensaje = 'Sin stock suficiente';\n    END IF;\nEND //\nDELIMITER ;\n\nCALL validar_stock(1, 2, @valido, @msg);\nSELECT @valido, @msg;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE validar_stock(IN p_producto_id INT, IN p_cantidad INT, OUT p_valido BOOLEAN, OUT p_mensaje VARCHAR(200))\nBEGIN\n    DECLARE v_stock INT;\n    SELECT stock INTO v_stock FROM productos WHERE id = p_producto_id;\n    IF v_stock >= p_cantidad THEN\n        SET p_valido = TRUE;\n        SET p_mensaje = 'OK';\n    ELSE\n        SET p_valido = FALSE;\n        SET p_mensaje = 'Sin stock suficiente';\n    END IF;\nEND //\nDELIMITER ;\n\nCALL validar_stock(1, 2, @valido, @msg);\nSELECT @valido, @msg;",
          validate: validateIfReto3,
        },
      ],
    },
  },
  {
    key: 'case',
    path: '/campus/leccion-13-6',
    aliasPath: '/leccion-13-6',
    code: '13.6',
    title: 'Lección 13.6 · Sentencia CASE',
    subtitle: 'CASE simple, CASE buscado, ELSE obligatorio y error 1339',
    headerBadge: 'Procedimientos Almacenados · Lección 13.6',
    config: {
      lessonHeaderLabel: 'Lección 13.6 · Sentencia CASE',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.6 completada',
      allowDml: true,
      defaultQuery: '-- Simplificá múltiples caminos con CASE ... END CASE\n',
      stepShortLabels: [
        'CASE simple',
        'CASE buscado',
        'ELSE y Error 1339',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_6_completed',
      nextLesson: {
        label: 'Ir a Lección 13.7 · Bucle WHILE',
        to: '/campus/leccion-13-7',
      },
      sections: [
        {
          id: 'case-simple',
          number: '01',
          title: 'CASE simple (opciones discretas)',
          summary:
            'CASE simple compara una variable contra valores puntuales sin repetir el nombre de la variable en cada condición.',
          paragraphs: [
            'No confundas la sentencia CASE ... END CASE (control de flujo dentro de procedimientos) con la expresión CASE ... END que se usa dentro de SELECT.',
          ],
          examples: [
            {
              label: 'Describir el estado de un pedido',
              sql: "DELIMITER //\n\nCREATE PROCEDURE estado_pedido(IN ped_id INT)\nBEGIN\n    DECLARE v_estado VARCHAR(20);\n    DECLARE v_descripcion VARCHAR(100);\n    SELECT estado INTO v_estado FROM pedidos WHERE id = ped_id;\n    CASE v_estado\n        WHEN 'pendiente' THEN SET v_descripcion = 'Esperando procesamiento';\n        WHEN 'procesando' THEN SET v_descripcion = 'En preparación';\n        WHEN 'enviado' THEN SET v_descripcion = 'En camino';\n        WHEN 'entregado' THEN SET v_descripcion = 'Entregado';\n        WHEN 'cancelado' THEN SET v_descripcion = 'Cancelado';\n        ELSE SET v_descripcion = 'Estado desconocido';\n    END CASE;\n    SELECT ped_id AS pedido, v_estado AS estado, v_descripcion AS descripcion;\nEND //\n\nDELIMITER ;\n\nCALL estado_pedido(1);",
            },
          ],
        },
        {
          id: 'case-buscado',
          number: '02',
          title: 'CASE buscado (condiciones booleanas)',
          summary:
            'El CASE buscado omite la expresión inicial y evalúa condiciones independientes en cada WHEN.',
          paragraphs: [
            'Es ideal para rangos numéricos o reglas compuestas. Igual que en ELSEIF, colocá las condiciones más restrictivas primero.',
          ],
          examples: [
            {
              label: 'Clasificar cliente por gasto total',
              sql: "DELIMITER //\n\nCREATE PROCEDURE clasificar_cliente(IN cli_id INT)\nBEGIN\n    DECLARE v_nombre VARCHAR(100);\n    DECLARE v_total_gastado DECIMAL(10,2);\n    DECLARE v_clasificacion VARCHAR(20);\n    SELECT nombre INTO v_nombre FROM clientes WHERE id = cli_id;\n    SELECT COALESCE(SUM(total), 0) INTO v_total_gastado FROM pedidos WHERE cliente_id = cli_id;\n    CASE\n        WHEN v_total_gastado > 2000 THEN SET v_clasificacion = 'VIP';\n        WHEN v_total_gastado > 1000 THEN SET v_clasificacion = 'Premium';\n        WHEN v_total_gastado > 0 THEN SET v_clasificacion = 'Regular';\n        ELSE SET v_clasificacion = 'Sin compras';\n    END CASE;\n    SELECT v_nombre AS cliente, v_total_gastado AS total_gastado, v_clasificacion AS clasificacion;\nEND //\n\nDELIMITER ;\n\nCALL clasificar_cliente(1);",
            },
          ],
        },
        {
          id: 'case-else',
          number: '03',
          title: 'Por qué incluir siempre ELSE (Error 1339)',
          summary:
            'En la sentencia CASE de procedimientos, omitir ELSE lanza ERROR 1339 si ningún WHEN coincide.',
          paragraphs: [
            'A diferencia del CASE en SELECT (que devuelve NULL cuando no hay coincidencia), la sentencia CASE falla en tiempo de ejecución si no contempla una rama ELSE.',
          ],
          examples: [
            {
              label: 'Ejemplo seguro con ELSE',
              sql: "DELIMITER //\nCREATE PROCEDURE describir_estado(IN p_estado VARCHAR(30))\nBEGIN\n    DECLARE v_msg VARCHAR(60);\n    CASE p_estado\n        WHEN 'entregado' THEN SET v_msg = 'Finalizado';\n        ELSE SET v_msg = 'Otro estado';\n    END CASE;\n    SELECT v_msg AS mensaje;\nEND //\nDELIMITER ;\n\nCALL describir_estado('desconocido');",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'case-reto-1',
          number: 1,
          title: 'Reto 1: estado_pedido con CASE simple',
          description:
            'Creá estado_pedido(IN ped_id INT) usando CASE v_estado con rama ELSE que devuelva ped_id, v_estado y descripcion.',
          starterSql: 'DELIMITER //\n\n-- Usá CASE v_estado WHEN ... THEN ... ELSE ... END CASE;\n\nDELIMITER ;\n',
          conceptualHint: 'Incluí siempre ELSE antes de END CASE.',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE estado_pedido(IN ped_id INT)\nBEGIN\n    DECLARE v_estado VARCHAR(20);\n    DECLARE v_descripcion VARCHAR(100);\n    SELECT estado INTO v_estado FROM pedidos WHERE id = ped_id;\n    CASE v_estado\n        WHEN 'entregado' THEN SET v_descripcion = 'Entregado';\n        WHEN 'pendiente' THEN SET v_descripcion = 'Pendiente';\n        ELSE SET v_descripcion = 'Otro';\n    END CASE;\n    SELECT ped_id AS pedido, v_estado AS estado, v_descripcion AS descripcion;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE estado_pedido(IN ped_id INT)\nBEGIN\n    DECLARE v_estado VARCHAR(20);\n    DECLARE v_descripcion VARCHAR(100);\n    SELECT estado INTO v_estado FROM pedidos WHERE id = ped_id;\n    CASE v_estado\n        WHEN 'entregado' THEN SET v_descripcion = 'Entregado';\n        WHEN 'pendiente' THEN SET v_descripcion = 'Pendiente';\n        ELSE SET v_descripcion = 'Otro';\n    END CASE;\n    SELECT ped_id AS pedido, v_estado AS estado, v_descripcion AS descripcion;\nEND //\nDELIMITER ;",
          validate: validateCaseReto1,
        },
        {
          id: 'case-reto-2',
          number: 2,
          title: 'Reto 2: clasificar_cliente con CASE buscado',
          description:
            'Creá clasificar_cliente(IN cli_id INT) con CASE WHEN ... THEN ... ELSE ... END CASE y devolvé la columna clasificacion.',
          starterSql: 'DELIMITER //\n\n-- Usá CASE buscado (sin expresión después de CASE)\n\nDELIMITER ;\n',
          conceptualHint:
            'SELECT COALESCE(SUM(total), 0) INTO v_total FROM pedidos WHERE cliente_id = cli_id;',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE clasificar_cliente(IN cli_id INT)\nBEGIN\n    DECLARE v_total DECIMAL(10,2);\n    DECLARE v_clasificacion VARCHAR(20);\n    SELECT COALESCE(SUM(total), 0) INTO v_total FROM pedidos WHERE cliente_id = cli_id;\n    CASE\n        WHEN v_total > 1000 THEN SET v_clasificacion = 'VIP';\n        ELSE SET v_clasificacion = 'Regular';\n    END CASE;\n    SELECT v_total, v_clasificacion AS clasificacion;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE clasificar_cliente(IN cli_id INT)\nBEGIN\n    DECLARE v_total DECIMAL(10,2);\n    DECLARE v_clasificacion VARCHAR(20);\n    SELECT COALESCE(SUM(total), 0) INTO v_total FROM pedidos WHERE cliente_id = cli_id;\n    CASE\n        WHEN v_total > 1000 THEN SET v_clasificacion = 'VIP';\n        ELSE SET v_clasificacion = 'Regular';\n    END CASE;\n    SELECT v_total, v_clasificacion AS clasificacion;\nEND //\nDELIMITER ;",
          validate: validateCaseReto2,
        },
        {
          id: 'case-reto-3',
          number: 3,
          title: 'Reto 3: Prevenir Error 1339 con ELSE',
          description:
            "Creá describir_estado(IN p_estado VARCHAR(30)) con CASE y ELSE para que CALL describir_estado('desconocido'); no arroje error.",
          starterSql: 'DELIMITER //\n\n-- Agregá rama ELSE obligatoria\n\nDELIMITER ;\n',
          conceptualHint:
            "CASE p_estado WHEN 'entregado' THEN ... ELSE SET v_msg = 'Otro'; END CASE;",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE describir_estado(IN p_estado VARCHAR(30))\nBEGIN\n    DECLARE v_msg VARCHAR(50);\n    CASE p_estado\n        WHEN 'entregado' THEN SET v_msg = 'Listo';\n        ELSE SET v_msg = 'Otro';\n    END CASE;\n    SELECT v_msg;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE describir_estado(IN p_estado VARCHAR(30))\nBEGIN\n    DECLARE v_msg VARCHAR(50);\n    CASE p_estado\n        WHEN 'entregado' THEN SET v_msg = 'Listo';\n        ELSE SET v_msg = 'Otro';\n    END CASE;\n    SELECT v_msg;\nEND //\nDELIMITER ;",
          validate: validateCaseReto3,
        },
      ],
    },
  },
  {
    key: 'while',
    path: '/campus/leccion-13-7',
    aliasPath: '/leccion-13-7',
    code: '13.7',
    title: 'Lección 13.7 · Bucle WHILE',
    subtitle: 'WHILE ... DO ... END WHILE, factorial y condición inicial falsa',
    headerBadge: 'Procedimientos Almacenados · Lección 13.7',
    config: {
      lessonHeaderLabel: 'Lección 13.7 · Bucle WHILE',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.7 completada',
      allowDml: true,
      defaultQuery: '-- Repetí sentencias mientras se cumpla una condición\n',
      stepShortLabels: [
        'Sintaxis y cuenta',
        'Factorial con OUT',
        'Condición falsa inicial',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_7_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_7_completed',
      nextLesson: {
        label: 'Ir a Lección 13.8 · ALTER PROCEDURE',
        to: '/campus/leccion-13-8',
      },
      sections: [
        {
          id: 'while-basico',
          number: '01',
          title: 'Sintaxis y cuenta regresiva',
          summary:
            'WHILE evalúa la condición antes de cada iteración: repite el bloque mientras sea verdadera.',
          paragraphs: [
            'Podés modificar un parámetro IN dentro del procedimiento porque es una copia local y no altera la variable del llamador.',
          ],
          examples: [
            {
              label: 'Cuenta regresiva con WHILE',
              sql: "DELIMITER //\n\nCREATE PROCEDURE cuenta_regresiva(IN inicio INT)\nBEGIN\n    DECLARE resultado VARCHAR(500) DEFAULT '';\n    WHILE inicio > 0 DO\n        SET resultado = CONCAT(resultado, inicio, ' ');\n        SET inicio = inicio - 1;\n    END WHILE;\n    SELECT TRIM(resultado) AS cuenta;\nEND //\n\nDELIMITER ;\n\nCALL cuenta_regresiva(5);",
            },
          ],
        },
        {
          id: 'while-factorial',
          number: '02',
          title: 'Cálculo iterativo: factorial con OUT',
          summary:
            'Combinar WHILE con un parámetro OUT permite devolver resultados acumulados (usá BIGINT para números grandes).',
          paragraphs: [
            'Con INT el factorial desborda a partir de 13!; con BIGINT podés llegar hasta 20!.',
          ],
          examples: [
            {
              label: 'Factorial de 5',
              sql: 'DELIMITER //\n\nCREATE PROCEDURE factorial(IN n INT, OUT resultado BIGINT)\nBEGIN\n    SET resultado = 1;\n    WHILE n > 1 DO\n        SET resultado = resultado * n;\n        SET n = n - 1;\n    END WHILE;\nEND //\n\nDELIMITER ;\n\nCALL factorial(5, @fact);\nSELECT @fact AS factorial_5;',
            },
          ],
        },
        {
          id: 'while-falso',
          number: '03',
          title: 'Condición falsa desde el inicio',
          summary:
            'Si la condición es falsa al entrar, el cuerpo del WHILE no se ejecuta ni una sola vez.',
          paragraphs: [
            'Esa es la diferencia clave frente a REPEAT: REPEAT siempre se ejecuta al menos una vez porque evalúa la condición al final.',
          ],
          examples: [
            {
              label: 'WHILE que no se ejecuta',
              sql: "DELIMITER //\nCREATE PROCEDURE ejemplo_while_vacio()\nBEGIN\n    DECLARE i INT DEFAULT 10;\n    DECLARE ejecuto VARCHAR(5) DEFAULT 'No';\n    WHILE i < 5 DO\n        SET ejecuto = 'Sí';\n        SET i = i + 1;\n    END WHILE;\n    SELECT ejecuto AS se_ejecuto, i AS valor_i;\nEND //\nDELIMITER ;\n\nCALL ejemplo_while_vacio();",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'while-reto-1',
          number: 1,
          title: 'Reto 1: cuenta_regresiva(5)',
          description:
            "Creá cuenta_regresiva(IN inicio INT) usando WHILE para devolver '5 4 3 2 1' en la columna cuenta al llamarlo con 5.",
          starterSql: 'DELIMITER //\n\n-- Usá WHILE inicio > 0 DO ... END WHILE;\n\nDELIMITER ;\n',
          conceptualHint:
            "Concatená resultado con CONCAT(resultado, inicio, ' ') y al final usá TRIM(resultado) AS cuenta.",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE cuenta_regresiva(IN inicio INT)\nBEGIN\n    DECLARE resultado VARCHAR(500) DEFAULT '';\n    WHILE inicio > 0 DO\n        SET resultado = CONCAT(resultado, inicio, ' ');\n        SET inicio = inicio - 1;\n    END WHILE;\n    SELECT TRIM(resultado) AS cuenta;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE cuenta_regresiva(IN inicio INT)\nBEGIN\n    DECLARE resultado VARCHAR(500) DEFAULT '';\n    WHILE inicio > 0 DO\n        SET resultado = CONCAT(resultado, inicio, ' ');\n        SET inicio = inicio - 1;\n    END WHILE;\n    SELECT TRIM(resultado) AS cuenta;\nEND //\nDELIMITER ;",
          validate: validateWhileReto1,
        },
        {
          id: 'while-reto-2',
          number: 2,
          title: 'Reto 2: factorial(5, @fact)',
          description:
            'Creá factorial(IN n INT, OUT resultado BIGINT), ejecutá CALL factorial(5, @fact); y verificá con SELECT @fact AS factorial_5;.',
          starterSql: 'DELIMITER //\n\n-- Multiplicá resultado = resultado * n mientras n > 1\n\nDELIMITER ;\n',
          conceptualHint: 'Inicializá SET resultado = 1; antes del WHILE.',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE factorial(IN n INT, OUT resultado BIGINT)\nBEGIN\n    SET resultado = 1;\n    WHILE n > 1 DO\n        SET resultado = resultado * n;\n        SET n = n - 1;\n    END WHILE;\nEND //\nDELIMITER ;\n\nCALL factorial(5, @fact);\nSELECT @fact AS factorial_5;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE factorial(IN n INT, OUT resultado BIGINT)\nBEGIN\n    SET resultado = 1;\n    WHILE n > 1 DO\n        SET resultado = resultado * n;\n        SET n = n - 1;\n    END WHILE;\nEND //\nDELIMITER ;\n\nCALL factorial(5, @fact);\nSELECT @fact AS factorial_5;',
          validate: validateWhileReto2,
        },
        {
          id: 'while-reto-3',
          number: 3,
          title: 'Reto 3: Comprobar 0 ejecuciones',
          description:
            "Creá ejemplo_while_vacio() con i = 10, ejecuto = 'No' y WHILE i < 5 DO SET ejecuto = 'Sí'; ... END WHILE; devolviendo se_ejecuto.",
          starterSql: 'DELIMITER //\n\n-- Condición falsa desde el inicio\n\nDELIMITER ;\n',
          conceptualHint:
            "SELECT ejecuto AS se_ejecuto, i AS valor_i;",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE ejemplo_while_vacio()\nBEGIN\n    DECLARE i INT DEFAULT 10;\n    DECLARE ejecuto VARCHAR(5) DEFAULT 'No';\n    WHILE i < 5 DO\n        SET ejecuto = 'Sí';\n        SET i = i + 1;\n    END WHILE;\n    SELECT ejecuto AS se_ejecuto, i AS valor_i;\nEND //\nDELIMITER ;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE ejemplo_while_vacio()\nBEGIN\n    DECLARE i INT DEFAULT 10;\n    DECLARE ejecuto VARCHAR(5) DEFAULT 'No';\n    WHILE i < 5 DO\n        SET ejecuto = 'Sí';\n        SET i = i + 1;\n    END WHILE;\n    SELECT ejecuto AS se_ejecuto, i AS valor_i;\nEND //\nDELIMITER ;",
          validate: validateWhileReto3,
        },
      ],
    },
  },
  {
    key: 'alter-procedure',
    path: '/campus/leccion-13-8',
    aliasPath: '/leccion-13-8',
    code: '13.8',
    title: 'Lección 13.8 · ALTER PROCEDURE',
    subtitle: 'COMMENT, SQL SECURITY, READS SQL DATA y límites frente a DROP + CREATE',
    headerBadge: 'Procedimientos Almacenados · Lección 13.8',
    config: {
      lessonHeaderLabel: 'Lección 13.8 · ALTER PROCEDURE',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: 'Lección 13.8 completada',
      allowDml: true,
      defaultQuery: '-- Modificá metadatos y seguridad sin recrear el procedimiento\n',
      stepShortLabels: [
        'Qué puede cambiar',
        'SQL SECURITY y acceso',
        'Cambiar el cuerpo',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_8_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_8_completed',
      nextLesson: {
        label: 'Ir a Lección 13.9 · DROP PROCEDURE',
        to: '/campus/leccion-13-9',
      },
      sections: [
        {
          id: 'aproc-alcance',
          number: '01',
          title: 'Qué puede (y qué no puede) cambiar ALTER PROCEDURE',
          summary:
            'ALTER PROCEDURE modifica COMMENT, SQL SECURITY y la característica SQL, preservando los permisos EXECUTE.',
          paragraphs: [
            'NO puede cambiar el cuerpo (entre BEGIN y END), ni los parámetros, ni el nombre (MySQL no tiene RENAME PROCEDURE). Para cualquiera de esos tres cambios necesitás DROP + CREATE.',
          ],
          examples: [
            {
              label: 'Actualizar el COMMENT y verificar',
              sql: "DELIMITER //\nCREATE PROCEDURE sp_ejemplo()\nBEGIN\n    SELECT COUNT(*) AS total FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ejemplo\nCOMMENT 'Cuenta el total de productos en tienda_mysql';\n\nSELECT ROUTINE_NAME, ROUTINE_COMMENT\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql';",
            },
          ],
        },
        {
          id: 'aproc-seguridad',
          number: '02',
          title: 'Cambiar SQL SECURITY y característica SQL',
          summary:
            'Podés alternar entre DEFINER e INVOKER y declarar READS SQL DATA, MODIFIES SQL DATA, CONTAINS SQL o NO SQL.',
          paragraphs: [
            'Podés combinar varios cambios en una única sentencia ALTER PROCEDURE para aplicarlos de forma atómica.',
          ],
          examples: [
            {
              label: 'Cambios combinados en una sentencia',
              sql: "DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nSQL SECURITY DEFINER\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ver_precios\nSQL SECURITY INVOKER\nREADS SQL DATA\nCOMMENT 'Procedimiento público para consultar precios';\n\nSHOW CREATE PROCEDURE sp_ver_precios;",
            },
          ],
        },
        {
          id: 'aproc-cuerpo',
          number: '03',
          title: 'Patrón seguro para modificar el cuerpo',
          summary:
            'Guardá la definición con SHOW CREATE PROCEDURE, hacé DROP PROCEDURE IF EXISTS y recreá el procedimiento.',
          paragraphs: [
            'Recordá que el DROP elimina los permisos GRANT EXECUTE asociados, así que después del CREATE hay que volver a otorgarlos.',
          ],
          examples: [
            {
              label: 'Verificar DEFINER antes de alterar',
              sql: "DELIMITER //\nCREATE PROCEDURE sp_info()\nBEGIN\n    SELECT COUNT(*) AS total FROM categorias;\nEND //\nDELIMITER ;\n\nSELECT ROUTINE_NAME, DEFINER, SQL_SECURITY_TYPE\nFROM information_schema.ROUTINES\nWHERE ROUTINE_SCHEMA = 'tienda_mysql';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'aproc-reto-1',
          number: 1,
          title: 'Reto 1: Agregar COMMENT con ALTER PROCEDURE',
          description:
            'Creá sp_ejemplo() y actualizale el COMMENT usando ALTER PROCEDURE sp_ejemplo COMMENT \'...\';.',
          starterSql:
            'DELIMITER //\nCREATE PROCEDURE sp_ejemplo()\nBEGIN\n    SELECT COUNT(*) AS total FROM productos;\nEND //\nDELIMITER ;\n\n-- Agregá COMMENT con ALTER PROCEDURE\n',
          conceptualHint:
            "ALTER PROCEDURE sp_ejemplo COMMENT 'Cuenta el total de productos';",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE sp_ejemplo()\nBEGIN\n    SELECT COUNT(*) AS total FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ejemplo COMMENT '___';",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE sp_ejemplo()\nBEGIN\n    SELECT COUNT(*) AS total FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ejemplo COMMENT 'Cuenta el total de productos';",
          validate: validateAlterProcReto1,
        },
        {
          id: 'aproc-reto-2',
          number: 2,
          title: 'Reto 2: Cambiar SQL SECURITY a INVOKER',
          description:
            'Modificá sp_ver_precios para que pase de DEFINER a SQL SECURITY INVOKER usando ALTER PROCEDURE.',
          starterSql:
            'DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nSQL SECURITY DEFINER\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\n-- Cambiá a INVOKER\n',
          conceptualHint: 'ALTER PROCEDURE sp_ver_precios SQL SECURITY INVOKER;',
          structureSkeleton:
            'DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nSQL SECURITY DEFINER\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ver_precios SQL SECURITY ___;',
          solutionSql:
            'DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nSQL SECURITY DEFINER\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ver_precios SQL SECURITY INVOKER;',
          validate: validateAlterProcReto2,
        },
        {
          id: 'aproc-reto-3',
          number: 3,
          title: 'Reto 3: Múltiples cambios en un solo ALTER',
          description:
            'Modificá sp_ver_precios en una sola sentencia para agregar READS SQL DATA y un COMMENT descriptivo.',
          starterSql:
            'DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\n-- Aplicá READS SQL DATA y COMMENT juntos\n',
          conceptualHint:
            "ALTER PROCEDURE sp_ver_precios READS SQL DATA COMMENT 'Consulta precios';",
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ver_precios READS SQL DATA COMMENT '___';",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE sp_ver_precios()\nBEGIN\n    SELECT nombre, precio FROM productos;\nEND //\nDELIMITER ;\n\nALTER PROCEDURE sp_ver_precios READS SQL DATA COMMENT 'Consulta de precios del catálogo';",
          validate: validateAlterProcReto3,
        },
      ],
    },
  },
  {
    key: 'drop-procedure',
    path: '/campus/leccion-13-9',
    aliasPath: '/leccion-13-9',
    code: '13.9',
    title: 'Lección 13.9 · DROP PROCEDURE',
    subtitle: 'IF EXISTS, Note 1305, permisos, DROP + CREATE y DROP FUNCTION',
    headerBadge: 'Procedimientos Almacenados · Lección 13.9',
    config: {
      lessonHeaderLabel: 'Lección 13.9 · DROP PROCEDURE',
      moduleSubtitle: 'Procedimientos Almacenados',
      completedTitle: '¡Módulo de Procedimientos Almacenados completado!',
      allowDml: true,
      defaultQuery: '-- Eliminá y recreá procedimientos de forma segura\n',
      stepShortLabels: [
        'DROP e IF EXISTS',
        'Verificar y permisos',
        'DROP + CREATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_13_9_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_13_9_completed',
      nextLesson: {
        label: 'Ir a Lección 14.0 · Funciones Almacenadas',
        to: '/campus/leccion-14-0',
      },
      sections: [
        {
          id: 'dproc-basico',
          number: '01',
          title: 'DROP PROCEDURE, IF EXISTS y Note 1305',
          summary:
            'DROP PROCEDURE borra definitivamente la definición del catálogo. Con IF EXISTS evita errores y emite una Note 1305.',
          paragraphs: [
            'Antes de eliminar un procedimiento en producción, guardá su código con SHOW CREATE PROCEDURE y verificá que no haya otros procedimientos o aplicaciones que dependan de él.',
          ],
          examples: [
            {
              label: 'IF EXISTS genera Note 1305 en SHOW WARNINGS',
              sql: 'DROP PROCEDURE IF EXISTS sp_inexistente;\nSHOW WARNINGS;',
            },
          ],
        },
        {
          id: 'dproc-permisos',
          number: '02',
          title: 'Permisos y verificación previa',
          summary:
            'Para eliminar un procedimiento necesitás ALTER ROUTINE o ser su DEFINER.',
          paragraphs: [
            'Recordá que DROP PROCEDURE y DROP FUNCTION no son intercambiables: cada comando elimina únicamente su tipo de objeto.',
          ],
          examples: [
            {
              label: 'Revisar permisos actuales',
              sql: 'SHOW GRANTS FOR CURRENT_USER();',
            },
          ],
        },
        {
          id: 'dproc-recrear',
          number: '03',
          title: 'Patrón DROP + CREATE (no existe CREATE OR REPLACE PROCEDURE)',
          summary:
            'A diferencia de las vistas, MySQL no tiene CREATE OR REPLACE PROCEDURE, así que el estándar es DROP IF EXISTS + CREATE.',
          paragraphs: [
            'El DROP IF EXISTS garantiza que tu script de migración sea idempotente y pueda ejecutarse tanto en bases nuevas como en bases ya inicializadas.',
          ],
          examples: [
            {
              label: 'Actualizar sp_productos con DROP + CREATE',
              sql: 'DROP PROCEDURE IF EXISTS sp_productos;\n\nDELIMITER //\n\nCREATE PROCEDURE sp_productos()\nBEGIN\n    SELECT nombre, precio, stock\n    FROM productos\n    WHERE stock > 0\n    ORDER BY nombre;\nEND //\n\nDELIMITER ;\n\nCALL sp_productos();',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dproc-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar sp_test con IF EXISTS',
          description:
            'Creá sp_test() y eliminalo usando DROP PROCEDURE IF EXISTS sp_test;.',
          starterSql:
            "DELIMITER //\nCREATE PROCEDURE sp_test()\nBEGIN\n    SELECT 'Hola';\nEND //\nDELIMITER ;\n\n-- Eliminá sp_test\n",
          conceptualHint: 'DROP PROCEDURE IF EXISTS sp_test;',
          structureSkeleton:
            "DELIMITER //\nCREATE PROCEDURE sp_test()\nBEGIN\n    SELECT 'Hola';\nEND //\nDELIMITER ;\n\nDROP PROCEDURE IF EXISTS ___;",
          solutionSql:
            "DELIMITER //\nCREATE PROCEDURE sp_test()\nBEGIN\n    SELECT 'Hola';\nEND //\nDELIMITER ;\n\nDROP PROCEDURE IF EXISTS sp_test;",
          validate: validateDropProcReto1,
        },
        {
          id: 'dproc-reto-2',
          number: 2,
          title: 'Reto 2: Ver la Note 1305',
          description:
            'Ejecutá DROP PROCEDURE IF EXISTS sp_inexistente; seguido de SHOW WARNINGS;.',
          starterSql: '-- Probá IF EXISTS sobre un procedimiento que no existe\n',
          conceptualHint:
            'DROP PROCEDURE IF EXISTS sp_inexistente;\nSHOW WARNINGS;',
          structureSkeleton:
            'DROP PROCEDURE IF EXISTS sp_inexistente;\nSHOW ___;',
          solutionSql:
            'DROP PROCEDURE IF EXISTS sp_inexistente;\nSHOW WARNINGS;',
          validate: validateDropProcReto2,
        },
        {
          id: 'dproc-reto-3',
          number: 3,
          title: 'Reto 3: Patrón DROP + CREATE',
          description:
            'Usá DROP PROCEDURE IF EXISTS sp_productos; y luego creá sp_productos() seleccionando nombre, precio y stock desde productos.',
          starterSql: '-- Patrón estándar de actualización en MySQL\n',
          conceptualHint:
            'DROP PROCEDURE IF EXISTS sp_productos; seguido de DELIMITER // CREATE PROCEDURE sp_productos() ... END // DELIMITER ;',
          structureSkeleton:
            'DROP PROCEDURE IF EXISTS sp_productos;\n\nDELIMITER //\nCREATE PROCEDURE sp_productos()\nBEGIN\n    SELECT nombre, precio, stock FROM productos;\nEND //\nDELIMITER ;',
          solutionSql:
            'DROP PROCEDURE IF EXISTS sp_productos;\n\nDELIMITER //\nCREATE PROCEDURE sp_productos()\nBEGIN\n    SELECT nombre, precio, stock FROM productos;\nEND //\nDELIMITER ;',
          validate: validateDropProcReto3,
        },
      ],
    },
  },
];

export function getProceduresLesson(
  key: ProceduresLessonKey
): ProceduresLessonMeta {
  return PROCEDURES_LESSONS.find((l) => l.key === key) ?? PROCEDURES_LESSONS[0];
}
