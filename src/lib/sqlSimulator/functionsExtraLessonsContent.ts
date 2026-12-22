import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAbsReto1,
  validateAbsReto2,
  validateAbsReto3,
  validateCeilReto1,
  validateCeilReto2,
  validateCeilReto3,
  validateCharLengthReto1,
  validateCharLengthReto2,
  validateCharLengthReto3,
  validateConcatReto1,
  validateConcatReto2,
  validateConcatReto3,
  validateFloorReto1,
  validateFloorReto2,
  validateFloorReto3,
  validateLeftReto1,
  validateLeftReto2,
  validateLeftReto3,
  validateLengthReto1,
  validateLengthReto2,
  validateLengthReto3,
  validateLowerReto1,
  validateLowerReto2,
  validateLowerReto3,
  validateModReto1,
  validateModReto2,
  validateModReto3,
  validateRandReto1,
  validateRandReto2,
  validateRandReto3,
  validateRightReto1,
  validateRightReto2,
  validateRightReto3,
  validateRoundReto1,
  validateRoundReto2,
  validateRoundReto3,
  validateTrimReto1,
  validateTrimReto2,
  validateTrimReto3,
  validateTruncateFnReto1,
  validateTruncateFnReto2,
  validateTruncateFnReto3,
  validateUpperReto1,
  validateUpperReto2,
  validateUpperReto3,
} from './functionsExtraValidators';

export type FunctionsExtraLessonKey =
  | 'concat'
  | 'length'
  | 'char-length'
  | 'left'
  | 'right'
  | 'lower'
  | 'upper'
  | 'trim'
  | 'abs'
  | 'ceil'
  | 'floor'
  | 'round'
  | 'truncate-fn'
  | 'mod'
  | 'rand';

export interface FunctionsExtraLessonMeta {
  key: FunctionsExtraLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const FUNCTIONS_STRING_AND_NUMERIC_LESSONS: FunctionsExtraLessonMeta[] = [
  // =========================================================================
  // FUNCIONES DE CADENA (11.10 – 11.17)
  // =========================================================================
  {
    key: 'concat',
    path: '/campus/leccion-11-10',
    aliasPath: '/leccion-11-10',
    code: '11.10',
    title: 'Lección 11.10 · CONCAT',
    subtitle: 'Unir cadenas, columnas, NULL, WHERE, GROUP_CONCAT y operador ||',
    headerBadge: 'Funciones de cadena · Lección 11.10',
    config: {
      lessonHeaderLabel: 'Lección 11.10 · CONCAT',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.10 completada',
      defaultQuery: "-- Probá CONCAT() con texto, números y columnas\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'Columnas',
        'NULL y WHERE',
        'HTML, GROUP_CONCAT y ||',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_10_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_10_completed',
      nextLesson: {
        label: 'Ir a Lección 11.11 · LENGTH',
        to: '/campus/leccion-11-11',
      },
      sections: [
        {
          id: 'concat-sintaxis',
          number: '01',
          title: 'Sintaxis y ejemplos básicos',
          summary:
            'CONCAT une dos o más cadenas en una sola, sin añadir separadores ni fallar con números.',
          paragraphs: [
            'La función CONCAT es, junto con SUBSTRING, una de las funciones de cadena más usadas en el día a día: aparece al componer un nombre completo, construir un texto descriptivo, generar fragmentos HTML o preparar una etiqueta.',
            'Sus tres reglas clave: 1) acepta uno o más argumentos en orden; 2) si cualquier argumento es NULL, todo el resultado es NULL; 3) convierte automáticamente los valores numéricos a cadena.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'CONCAT(cadena1, cadena2, ..., cadenaN)',
            },
            {
              label: 'Cadenas literales',
              sql: "SELECT CONCAT('Hola', ' ', 'mundo') AS saludo;",
            },
            {
              label: 'Conversión automática de números',
              sql: "SELECT CONCAT('MySQL', ' ', 8.0) AS version;",
            },
          ],
        },
        {
          id: 'concat-columnas',
          number: '02',
          title: 'Concatenar columnas',
          summary:
            'Combiná columnas con texto fijo para formatear precios, etiquetas y nombres completos.',
          paragraphs: [
            'El uso real más frecuente es combinar columnas de una tabla con separadores explícitos (espacios, guiones o símbolos). Recordá que CONCAT no agrega espacios por su cuenta.',
          ],
          examples: [
            {
              label: 'Producto y precio en una sola celda',
              sql: "SELECT CONCAT(nombre, ' - $', precio) AS producto_precio\nFROM productos\nLIMIT 5;",
            },
            {
              label: 'Nombre completo de clientes',
              sql: "SELECT CONCAT(nombre, ' ', apellidos) AS nombre_completo, email\nFROM clientes\nLIMIT 5;",
            },
          ],
        },
        {
          id: 'concat-null-where',
          number: '03',
          title: 'CONCAT con NULL y dentro de WHERE',
          summary:
            'Un solo NULL contamina toda la cadena; protegelo con IFNULL, COALESCE o CONCAT_WS.',
          paragraphs: [
            'El error más común con CONCAT es olvidar que un argumento NULL convierte el resultado completo en NULL. Envolvé las columnas que puedan ser nulas en IFNULL o COALESCE, o usá CONCAT_WS para ignorarlos automáticamente.',
            'También puede usarse en WHERE junto con LIKE para buscar en varias columnas a la vez. Tené en cuenta que en tablas grandes aplicar CONCAT en el WHERE impide usar índices sobre esas columnas.',
          ],
          examples: [
            {
              label: 'Propagación de NULL',
              sql: "SELECT CONCAT('Hola', NULL, 'mundo') AS resultado;",
            },
            {
              label: 'Proteger con IFNULL',
              sql: "SELECT CONCAT('Stock: ', IFNULL(stock, 'Sin datos')) AS info\nFROM productos\nWHERE id = 1;",
            },
            {
              label: 'Buscar en varias columnas con WHERE',
              sql: "SELECT nombre, precio\nFROM productos\nWHERE CONCAT(nombre, ' ', precio) LIKE '%Pro%';",
            },
          ],
        },
        {
          id: 'concat-comparativas',
          number: '04',
          title: 'HTML, GROUP_CONCAT y el operador ||',
          summary:
            'Diferenciá CONCAT (una fila) de GROUP_CONCAT (varias filas) y evitá depender de || en MySQL.',
          paragraphs: [
            'Como CONCAT une texto sin más, también sirve para envolver valores en etiquetas HTML (por ejemplo <strong>...</strong>).',
            'No confundas CONCAT (une valores de una misma fila) con GROUP_CONCAT (función de agregación que une valores de varias filas). Y en MySQL, por defecto, || significa OR lógico; solo concatena si se activa sql_mode = PIPES_AS_CONCAT. Por portabilidad, usá siempre CONCAT.',
          ],
          examples: [
            {
              label: 'Construir etiquetas HTML',
              sql: "SELECT CONCAT('<strong>', nombre, '</strong>') AS html\nFROM categorias\nLIMIT 3;",
            },
            {
              label: 'GROUP_CONCAT une varias filas por grupo',
              sql: "SELECT c.nombre AS categoria,\nGROUP_CONCAT(p.nombre SEPARATOR ', ') AS productos\nFROM categorias c\nJOIN productos p ON c.id = p.categoria_id\nGROUP BY c.id, c.nombre\nLIMIT 3;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'concat-reto-1',
          number: 1,
          title: 'Reto 1: Producto y precio formateados',
          description:
            "Mostrá los primeros 5 productos en una columna producto_precio usando CONCAT(nombre, ' - $', precio).",
          starterSql: '-- Usá CONCAT() con LIMIT 5\n',
          conceptualHint: "Incluí ' - $' como argumento literal entre nombre y precio.",
          structureSkeleton:
            "SELECT CONCAT(___, ' - $', ___) AS producto_precio\nFROM productos\nLIMIT 5;",
          solutionSql:
            "SELECT CONCAT(nombre, ' - $', precio) AS producto_precio\nFROM productos\nLIMIT 5;",
          validate: validateConcatReto1,
        },
        {
          id: 'concat-reto-2',
          number: 2,
          title: 'Reto 2: Concatenar sin que NULL arruine el resultado',
          description:
            "Mostrá los 9 clientes concatenando nombre, ' - ' y telefono, reemplazando los NULL por 'Sin teléfono' con IFNULL o COALESCE.",
          starterSql: '-- Dos clientes tienen telefono = NULL\n',
          conceptualHint:
            "Envolvé telefono con IFNULL(telefono, 'Sin teléfono') dentro de CONCAT().",
          structureSkeleton:
            "SELECT CONCAT(nombre, ' - ', IFNULL(___, 'Sin teléfono')) AS contacto\nFROM clientes;",
          solutionSql:
            "SELECT CONCAT(nombre, ' - ', IFNULL(telefono, 'Sin teléfono')) AS contacto\nFROM clientes;",
          validate: validateConcatReto2,
        },
        {
          id: 'concat-reto-3',
          number: 3,
          title: 'Reto 3: Filtrar con CONCAT en WHERE',
          description:
            "Buscá nombre y precio de productos donde CONCAT(nombre, ' ', precio) LIKE '%Pro%'.",
          starterSql: '-- Usá CONCAT() dentro del WHERE\n',
          conceptualHint: "Combiná nombre y precio con un espacio dentro del WHERE y usá LIKE '%Pro%'.",
          structureSkeleton:
            "SELECT nombre, precio\nFROM productos\nWHERE CONCAT(___, ' ', ___) LIKE '%Pro%';",
          solutionSql:
            "SELECT nombre, precio\nFROM productos\nWHERE CONCAT(nombre, ' ', precio) LIKE '%Pro%';",
          validate: validateConcatReto3,
        },
      ],
    },
  },
  {
    key: 'length',
    path: '/campus/leccion-11-11',
    aliasPath: '/leccion-11-11',
    code: '11.11',
    title: 'Lección 11.11 · LENGTH',
    subtitle: 'Longitud en bytes, diferencia con CHAR_LENGTH, filtros y números',
    headerBadge: 'Funciones de cadena · Lección 11.11',
    config: {
      lessonHeaderLabel: 'Lección 11.11 · LENGTH',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.11 completada',
      defaultQuery: "-- Probá LENGTH() con ASCII, tildes, eñes y números\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'LENGTH vs CHAR_LENGTH',
        'Filtrar y ordenar',
        'Números y errores',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_11_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_11_completed',
      nextLesson: {
        label: 'Ir a Lección 11.12 · CHAR_LENGTH',
        to: '/campus/leccion-11-12',
      },
      sections: [
        {
          id: 'length-basico',
          number: '01',
          title: 'Sintaxis, vacío y NULL',
          summary:
            'LENGTH devuelve la longitud de una cadena medida en BYTES, no en caracteres.',
          paragraphs: [
            'Con texto ASCII puro cada carácter ocupa 1 byte, así que coincide con la cantidad de letras. Pero en UTF-8 las tildes y eñes ocupan 2 bytes (y otros alfabetos hasta 3 o 4).',
            'La cadena vacía devuelve 0, mientras que NULL devuelve NULL (ausencia de dato).',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'LENGTH(cadena)',
            },
            {
              label: 'Texto ASCII',
              sql: "SELECT LENGTH('Hola mundo') AS longitud;",
            },
            {
              label: 'Cadena vacía vs NULL',
              sql: "SELECT LENGTH('') AS vacia, LENGTH(NULL) AS nula;",
            },
          ],
        },
        {
          id: 'length-vs-char',
          number: '02',
          title: 'LENGTH vs CHAR_LENGTH',
          summary:
            'Si LENGTH y CHAR_LENGTH difieren, el texto contiene caracteres no ASCII (multibyte).',
          paragraphs: [
            'La é y la ñ ocupan 2 bytes en UTF-8 pero representan 1 solo carácter visible. Por eso LENGTH(\'café\') devuelve 5 mientras CHAR_LENGTH(\'café\') devuelve 4.',
            'Comparar ambas columnas sobre productos te permite detectar enseguida qué nombres llevan acentos o símbolos especiales.',
          ],
          examples: [
            {
              label: 'Comparar bytes y caracteres',
              sql: "SELECT\n    LENGTH('café') AS bytes_cafe,\n    CHAR_LENGTH('café') AS chars_cafe,\n    LENGTH('niño') AS bytes_nino,\n    CHAR_LENGTH('niño') AS chars_nino;",
            },
            {
              label: 'Aplicado a productos',
              sql: 'SELECT nombre, LENGTH(nombre) AS bytes, CHAR_LENGTH(nombre) AS caracteres\nFROM productos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'length-where-order',
          number: '03',
          title: 'Filtrar y ordenar por longitud',
          summary:
            'Usá LENGTH en WHERE u ORDER BY para localizar textos cortos o largos.',
          paragraphs: [
            'Igual que con otras funciones aplicadas a una columna, filtrar u ordenar por LENGTH(columna) impide aprovechar un índice sobre esa columna en tablas grandes.',
          ],
          examples: [
            {
              label: 'Productos con nombre corto (< 15 bytes)',
              sql: 'SELECT nombre, LENGTH(nombre) AS longitud\nFROM productos\nWHERE LENGTH(nombre) < 15;',
            },
            {
              label: 'Ordenar de más largo a más corto',
              sql: 'SELECT nombre, LENGTH(nombre) AS longitud\nFROM productos\nORDER BY LENGTH(nombre) DESC\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'length-numeros',
          number: '04',
          title: 'LENGTH con números y errores comunes',
          summary:
            'Convierte el número a texto (el punto decimal también cuenta). No la uses para validar límites de letras.',
          paragraphs: [
            'El error más serio es usar LENGTH para validar reglas tipo "máximo 50 caracteres": con tildes o eñes rechazará textos válidos. Además, VARCHAR(50) limita a 50 caracteres, no 50 bytes. Para validaciones orientadas al usuario, usá CHAR_LENGTH.',
          ],
          examples: [
            {
              label: 'LENGTH sobre valores numéricos',
              sql: 'SELECT\n    LENGTH(12345) AS entero,\n    LENGTH(3.14) AS decimal_num,\n    LENGTH(1299.99) AS precio;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'len-reto-1',
          number: 1,
          title: "Reto 1: Bytes de 'café'",
          description: "Calculá la longitud en bytes de 'café' usando LENGTH().",
          starterSql: "-- En UTF-8 la 'é' ocupa 2 bytes\n",
          conceptualHint: "Usá SELECT LENGTH('café') AS bytes_cafe;",
          structureSkeleton: "SELECT LENGTH('___') AS bytes_cafe;",
          solutionSql: "SELECT LENGTH('café') AS bytes_cafe;",
          validate: validateLengthReto1,
        },
        {
          id: 'len-reto-2',
          number: 2,
          title: 'Reto 2: Detectar nombres multibyte en productos',
          description:
            'Mostrá nombre, LENGTH(nombre) AS bytes y CHAR_LENGTH(nombre) AS caracteres para los 11 productos.',
          starterSql: '-- Compará ambas funciones\n',
          conceptualHint: 'Incluí LENGTH(nombre) y CHAR_LENGTH(nombre) sin LIMIT.',
          structureSkeleton:
            'SELECT nombre, ___(nombre) AS bytes, ___(nombre) AS caracteres\nFROM productos;',
          solutionSql:
            'SELECT nombre, LENGTH(nombre) AS bytes, CHAR_LENGTH(nombre) AS caracteres\nFROM productos;',
          validate: validateLengthReto2,
        },
        {
          id: 'len-reto-3',
          number: 3,
          title: 'Reto 3: Productos con menos de 15 bytes',
          description:
            'Mostrá nombre y LENGTH(nombre) AS longitud de los productos con LENGTH(nombre) < 15.',
          starterSql: '-- Usá LENGTH(nombre) en WHERE\n',
          conceptualHint: 'Filtrá WHERE LENGTH(nombre) < 15.',
          structureSkeleton:
            'SELECT nombre, LENGTH(nombre) AS longitud\nFROM productos\nWHERE LENGTH(nombre) < ___;',
          solutionSql:
            'SELECT nombre, LENGTH(nombre) AS longitud\nFROM productos\nWHERE LENGTH(nombre) < 15;',
          validate: validateLengthReto3,
        },
      ],
    },
  },
  {
    key: 'char-length',
    path: '/campus/leccion-11-12',
    aliasPath: '/leccion-11-12',
    code: '11.12',
    title: 'Lección 11.12 · CHAR_LENGTH',
    subtitle: 'Conteo real de caracteres, validaciones, truncado y estadísticas',
    headerBadge: 'Funciones de cadena · Lección 11.12',
    config: {
      lessonHeaderLabel: 'Lección 11.12 · CHAR_LENGTH',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.12 completada',
      defaultQuery: "-- Probá CHAR_LENGTH() y su alias CHARACTER_LENGTH()\n",
      stepShortLabels: [
        'Diferencia con LENGTH',
        'Validar y ordenar',
        'Truncar con "..."',
        'Estadísticas y NULL',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_12_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_12_completed',
      nextLesson: {
        label: 'Ir a Lección 11.13 · LEFT',
        to: '/campus/leccion-11-13',
      },
      sections: [
        {
          id: 'cl-diff',
          number: '01',
          title: 'Sintaxis y diferencia con LENGTH',
          summary:
            'CHAR_LENGTH (alias CHARACTER_LENGTH) cuenta caracteres visibles sin importar cuántos bytes ocupe cada uno.',
          paragraphs: [
            'En español con tildes y eñes, o en idiomas como japonés (3 bytes por carácter en UTF-8), CHAR_LENGTH coincide siempre con lo que el usuario percibe como "cantidad de letras".',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'CHAR_LENGTH(cadena)\n-- Alias:\nCHARACTER_LENGTH(cadena)',
            },
            {
              label: 'Español y japonés',
              sql: "SELECT\n    CHAR_LENGTH('España') AS chars_es,\n    LENGTH('España') AS bytes_es,\n    CHAR_LENGTH('日本語') AS chars_jp,\n    LENGTH('日本語') AS bytes_jp;",
            },
          ],
        },
        {
          id: 'cl-validar-ordenar',
          number: '02',
          title: 'Validar longitud mínima y ordenar',
          summary:
            'La función correcta para validaciones de formularios y ordenación por cantidad de letras.',
          paragraphs: [
            'Usar LENGTH para límites máximos o mínimos rechazaría injustamente textos con acentos. CHAR_LENGTH evalúa la longitud real en caracteres.',
          ],
          examples: [
            {
              label: 'Clientes con nombre corto (< 5 caracteres)',
              sql: 'SELECT nombre, CHAR_LENGTH(nombre) AS caracteres\nFROM clientes\nWHERE CHAR_LENGTH(nombre) < 5;',
            },
            {
              label: 'Ordenar por longitud de apellidos',
              sql: 'SELECT nombre, apellidos,\n    CHAR_LENGTH(nombre) AS len_nombre,\n    CHAR_LENGTH(apellidos) AS len_apellidos\nFROM clientes\nORDER BY len_apellidos DESC\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'cl-truncar',
          number: '03',
          title: 'Truncar texto con puntos suspensivos',
          summary:
            'Combiná CHAR_LENGTH con CASE, LEFT y CONCAT para abreviar títulos largos de forma segura.',
          paragraphs: [
            'Es clave usar CHAR_LENGTH junto con LEFT (ambas operan por caracteres) para no partir nunca un carácter multibyte por la mitad.',
          ],
          examples: [
            {
              label: 'Recortar nombres mayores a 15 caracteres',
              sql: "SELECT\n    nombre,\n    CASE\n        WHEN CHAR_LENGTH(nombre) > 15\n        THEN CONCAT(LEFT(nombre, 15), '...')\n        ELSE nombre\n    END AS nombre_corto\nFROM productos\nLIMIT 6;",
            },
          ],
        },
        {
          id: 'cl-stats-null',
          number: '04',
          title: 'Estadísticas, NULL, vacío y espacio',
          summary:
            'NULL → NULL, cadena vacía → 0, un espacio → 1. Combinable con MIN, MAX y AVG.',
          paragraphs: [
            'Conviene recordar que el espacio es un carácter como cualquier otro, y que algunos emojis compuestos están formados por varios puntos de código Unicode.',
          ],
          examples: [
            {
              label: 'Distribución de longitudes de productos',
              sql: 'SELECT\n    MIN(CHAR_LENGTH(nombre)) AS minima,\n    MAX(CHAR_LENGTH(nombre)) AS maxima,\n    ROUND(AVG(CHAR_LENGTH(nombre)), 2) AS promedio\nFROM productos;',
            },
            {
              label: 'NULL, vacío y espacio',
              sql: "SELECT\n    CHAR_LENGTH(NULL) AS nulo,\n    CHAR_LENGTH('') AS vacio,\n    CHAR_LENGTH(' ') AS espacio;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'cl-reto-1',
          number: 1,
          title: "Reto 1: Caracteres de 'España'",
          description:
            "Usá CHAR_LENGTH() (o CHARACTER_LENGTH()) para obtener la cantidad de caracteres de 'España'.",
          starterSql: '-- Debe devolver 6\n',
          conceptualHint: "Usá SELECT CHAR_LENGTH('España') AS caracteres;",
          structureSkeleton: "SELECT CHAR_LENGTH('___') AS caracteres;",
          solutionSql: "SELECT CHAR_LENGTH('España') AS caracteres;",
          validate: validateCharLengthReto1,
        },
        {
          id: 'cl-reto-2',
          number: 2,
          title: 'Reto 2: Top 5 apellidos más largos',
          description:
            'Mostrá nombre, apellidos y CHAR_LENGTH(apellidos) AS len_apellidos de los 5 clientes con apellidos más largos.',
          starterSql: '-- Ordená DESC y usá LIMIT 5\n',
          conceptualHint: 'ORDER BY len_apellidos DESC LIMIT 5.',
          structureSkeleton:
            'SELECT nombre, apellidos, CHAR_LENGTH(apellidos) AS len_apellidos\nFROM clientes\nORDER BY len_apellidos ___\nLIMIT 5;',
          solutionSql:
            'SELECT nombre, apellidos, CHAR_LENGTH(apellidos) AS len_apellidos\nFROM clientes\nORDER BY len_apellidos DESC\nLIMIT 5;',
          validate: validateCharLengthReto2,
        },
        {
          id: 'cl-reto-3',
          number: 3,
          title: 'Reto 3: Truncar nombres largos con "..."',
          description:
            "Mostrá nombre y nombre_corto para los 11 productos: si CHAR_LENGTH(nombre) > 15, recortá con LEFT(nombre, 15) + '...'.",
          starterSql: '-- Combiná CASE, CHAR_LENGTH, LEFT y CONCAT\n',
          conceptualHint:
            "CASE WHEN CHAR_LENGTH(nombre) > 15 THEN CONCAT(LEFT(nombre, 15), '...') ELSE nombre END.",
          structureSkeleton:
            "SELECT nombre,\n    CASE\n        WHEN CHAR_LENGTH(nombre) > 15 THEN CONCAT(LEFT(nombre, 15), '...')\n        ELSE nombre\n    END AS nombre_corto\nFROM productos;",
          solutionSql:
            "SELECT nombre,\n    CASE\n        WHEN CHAR_LENGTH(nombre) > 15 THEN CONCAT(LEFT(nombre, 15), '...')\n        ELSE nombre\n    END AS nombre_corto\nFROM productos;",
          validate: validateCharLengthReto3,
        },
      ],
    },
  },
  {
    key: 'left',
    path: '/campus/leccion-11-13',
    aliasPath: '/leccion-11-13',
    code: '11.13',
    title: 'Lección 11.13 · LEFT',
    subtitle: 'Prefijos, iniciales, códigos, enmascarado y casos límite',
    headerBadge: 'Funciones de cadena · Lección 11.13',
    config: {
      lessonHeaderLabel: 'Lección 11.13 · LEFT',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.13 completada',
      defaultQuery: "-- Extraé caracteres desde el inicio con LEFT()\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'Iniciales y códigos',
        'Casos límite',
        'Enmascarado y relación',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_13_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_13_completed',
      nextLesson: {
        label: 'Ir a Lección 11.14 · RIGHT',
        to: '/campus/leccion-11-14',
      },
      sections: [
        {
          id: 'left-basico',
          number: '01',
          title: 'Sintaxis y ejemplos básicos',
          summary:
            'LEFT extrae los primeros N caracteres desde la izquierda respetando UTF-8.',
          paragraphs: [
            'Trabaja por caracteres, no por bytes. Funcionalmente equivale a SUBSTRING(cadena, 1, n), pero su sintaxis es más corta y clara cuando solo necesitás el inicio.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'LEFT(cadena, longitud)',
            },
            {
              label: 'Extraer primeros caracteres',
              sql: "SELECT LEFT('MySQL Tutorial', 5) AS tutorial, LEFT('Hola mundo', 4) AS saludo;",
            },
          ],
        },
        {
          id: 'left-iniciales',
          number: '02',
          title: 'Iniciales, códigos y GROUP BY',
          summary:
            'Combiná LEFT con UPPER para códigos cortos o con GROUP BY para conteos alfabéticos.',
          paragraphs: [
            'Recordá que LEFT corta por posición de carácter, no por palabras completas. Para cortar por palabras hay que combinarla con INSTR o SUBSTRING_INDEX.',
          ],
          examples: [
            {
              label: 'Inicial de productos',
              sql: 'SELECT nombre, LEFT(nombre, 1) AS inicial\nFROM productos\nLIMIT 5;',
            },
            {
              label: 'Códigos de categoría en mayúsculas',
              sql: 'SELECT nombre, UPPER(LEFT(nombre, 3)) AS codigo\nFROM categorias;',
            },
            {
              label: 'Agrupar por inicial',
              sql: 'SELECT LEFT(nombre, 1) AS inicial, COUNT(*) AS total\nFROM productos\nGROUP BY inicial\nORDER BY total DESC;',
            },
          ],
        },
        {
          id: 'left-limites',
          number: '03',
          title: 'Casos límite: longitud mayor y NULL',
          summary:
            'Si pedís más caracteres de los que existen, devuelve la cadena completa sin rellenar ni fallar.',
          paragraphs: [
            'No sirve para garantizar un tamaño fijo (para eso existe RPAD). Y si la entrada es NULL, devuelve NULL.',
          ],
          examples: [
            {
              label: 'Longitud mayor y NULL',
              sql: "SELECT LEFT('Hola', 100) AS completa, LEFT(NULL, 5) AS nula;",
            },
          ],
        },
        {
          id: 'left-mask',
          number: '04',
          title: 'Enmascarar emails y relación con RIGHT / SUBSTRING',
          summary:
            'Mostrá solo el inicio de un email ocultando el resto. LEFT toma el principio, RIGHT el final y SUBSTRING cualquier tramo.',
          paragraphs: [
            'Combinando LEFT con CONCAT podés mostrar vistas previas seguras en paneles e interfaces sin exponer la dirección completa.',
          ],
          examples: [
            {
              label: 'Ocultar emails de clientes',
              sql: "SELECT nombre, CONCAT(LEFT(email, 3), '***@***') AS email_oculto\nFROM clientes\nLIMIT 5;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'left-reto-1',
          number: 1,
          title: 'Reto 1: Códigos de 3 letras por categoría',
          description:
            'Mostrá nombre y UPPER(LEFT(nombre, 3)) AS codigo para las 10 categorías.',
          starterSql: '-- Combiná UPPER() y LEFT()\n',
          conceptualHint: 'SELECT nombre, UPPER(LEFT(nombre, 3)) AS codigo FROM categorias;',
          structureSkeleton: 'SELECT nombre, ___(LEFT(nombre, 3)) AS codigo\nFROM categorias;',
          solutionSql: 'SELECT nombre, UPPER(LEFT(nombre, 3)) AS codigo\nFROM categorias;',
          validate: validateLeftReto1,
        },
        {
          id: 'left-reto-2',
          number: 2,
          title: 'Reto 2: Contar productos por letra inicial',
          description:
            'Mostrá LEFT(nombre, 1) AS inicial y COUNT(*) AS total agrupado por inicial y ordenado de mayor a menor.',
          starterSql: '-- Usá GROUP BY inicial\n',
          conceptualHint: 'Agrupá por LEFT(nombre, 1) (o su alias inicial) y ordená por total DESC.',
          structureSkeleton:
            'SELECT LEFT(nombre, 1) AS inicial, COUNT(*) AS total\nFROM productos\nGROUP BY inicial\nORDER BY total DESC;',
          solutionSql:
            'SELECT LEFT(nombre, 1) AS inicial, COUNT(*) AS total\nFROM productos\nGROUP BY inicial\nORDER BY total DESC;',
          validate: validateLeftReto2,
        },
        {
          id: 'left-reto-3',
          number: 3,
          title: 'Reto 3: Enmascarar los emails de clientes',
          description:
            "Mostrá nombre y CONCAT(LEFT(email, 3), '***@***') AS email_oculto para los 9 clientes.",
          starterSql: '-- Usá CONCAT() y LEFT()\n',
          conceptualHint: "CONCAT(LEFT(email, 3), '***@***') sobre la tabla clientes.",
          structureSkeleton:
            "SELECT nombre, CONCAT(LEFT(email, 3), '***@***') AS email_oculto\nFROM clientes;",
          solutionSql:
            "SELECT nombre, CONCAT(LEFT(email, 3), '***@***') AS email_oculto\nFROM clientes;",
          validate: validateLeftReto3,
        },
      ],
    },
  },
  {
    key: 'right',
    path: '/campus/leccion-11-14',
    aliasPath: '/leccion-11-14',
    code: '11.14',
    title: 'Lección 11.14 · RIGHT',
    subtitle: 'Sufijos, dominios de email, enmascarado, LEFT+RIGHT y errores',
    headerBadge: 'Funciones de cadena · Lección 11.14',
    config: {
      lessonHeaderLabel: 'Lección 11.14 · RIGHT',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.14 completada',
      defaultQuery: "-- Extraé caracteres desde el final con RIGHT()\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'Dominios de email',
        'Enmascarar y límites',
        'Combinar y última palabra',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_14_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_14_completed',
      nextLesson: {
        label: 'Ir a Lección 11.15 · LOWER',
        to: '/campus/leccion-11-15',
      },
      sections: [
        {
          id: 'right-basico',
          number: '01',
          title: 'Sintaxis y ejemplos básicos',
          summary:
            'RIGHT extrae N caracteres desde el extremo derecho, trabajando a nivel de caracteres UTF-8.',
          paragraphs: [
            'Si longitud ≥ largo total, devuelve la cadena completa sin error. Si longitud es 0 o negativa, devuelve cadena vacía. Si cualquiera de los argumentos es NULL, devuelve NULL.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'RIGHT(cadena, longitud)',
            },
            {
              label: 'Extraer sufijo',
              sql: "SELECT RIGHT('MySQL Tutorial', 8) AS a, RIGHT('Hola mundo', 5) AS b;",
            },
          ],
        },
        {
          id: 'right-dominios',
          number: '02',
          title: 'Extraer dominios de email',
          summary:
            'Combiná RIGHT con CHAR_LENGTH e INSTR para obtener todo lo que está después de la @.',
          paragraphs: [
            'CHAR_LENGTH(email) - INSTR(email, \'@\') calcula exactamente cuántos caracteres hay a la derecha de la arroba. Podés usar esa misma expresión en GROUP BY para contar clientes por proveedor.',
          ],
          examples: [
            {
              label: 'Dominio de cada cliente',
              sql: "SELECT nombre, email,\n    RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio\nFROM clientes\nLIMIT 5;",
            },
            {
              label: 'Agrupar por dominio',
              sql: "SELECT\n    RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio,\n    COUNT(*) AS total_clientes\nFROM clientes\nGROUP BY dominio\nORDER BY total_clientes DESC;",
            },
          ],
        },
        {
          id: 'right-mask-limits',
          number: '03',
          title: 'Enmascarar teléfonos y valores especiales',
          summary:
            'Mostrá solo los últimos 4 dígitos para proteger datos sensibles.',
          paragraphs: [
            'Recordá que RIGHT se comporta igual que LEFT con NULL, cadenas vacías y longitudes mayores al texto. En WHERE impide el uso de índices convencionales.',
          ],
          examples: [
            {
              label: 'Últimos 4 dígitos del teléfono',
              sql: "SELECT nombre, CONCAT('***-', RIGHT(telefono, 4)) AS telefono_parcial\nFROM clientes\nWHERE telefono IS NOT NULL\nLIMIT 5;",
            },
            {
              label: 'Longitud mayor, NULL, vacía y 0',
              sql: "SELECT\n    RIGHT('Hola', 100) AS completa,\n    RIGHT(NULL, 5) AS con_null,\n    RIGHT('', 5) AS con_vacia,\n    RIGHT('Prueba', 0) AS longitud_cero;",
            },
          ],
        },
        {
          id: 'right-combos',
          number: '04',
          title: 'Combinar LEFT + RIGHT y extraer última palabra',
          summary:
            'RIGHT corta por caracteres, no por palabras. Para la última palabra usá SUBSTRING_INDEX.',
          paragraphs: [
            'Unir los primeros 3 y los últimos 3 caracteres con "..." te permite abreviar nombres largos. Y para obtener la última palabra de una frase, SUBSTRING_INDEX(..., \' \', -1) es la herramienta exacta.',
          ],
          examples: [
            {
              label: 'Abreviar nombres largos con ambos extremos',
              sql: "SELECT nombre,\n    CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado\nFROM productos\nWHERE CHAR_LENGTH(nombre) > 10\nLIMIT 5;",
            },
            {
              label: 'Última palabra con SUBSTRING_INDEX',
              sql: "SELECT SUBSTRING_INDEX('Base de datos relacional', ' ', -1) AS ultima_palabra;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'right-reto-1',
          number: 1,
          title: 'Reto 1: Extraer el dominio de email de los 9 clientes',
          description:
            "Mostrá nombre y RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio desde clientes.",
          starterSql: '-- Usá RIGHT, CHAR_LENGTH e INSTR\n',
          conceptualHint: "Restá INSTR(email, '@') a CHAR_LENGTH(email).",
          structureSkeleton:
            "SELECT nombre, RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio\nFROM clientes;",
          solutionSql:
            "SELECT nombre, RIGHT(email, CHAR_LENGTH(email) - INSTR(email, '@')) AS dominio\nFROM clientes;",
          validate: validateRightReto1,
        },
        {
          id: 'right-reto-2',
          number: 2,
          title: 'Reto 2: Enmascarar los 7 teléfonos no nulos',
          description:
            "Mostrá nombre y CONCAT('***-', RIGHT(telefono, 4)) AS tel_parcial para los clientes con telefono IS NOT NULL.",
          starterSql: '-- Filtrá WHERE telefono IS NOT NULL\n',
          conceptualHint: "Usá RIGHT(telefono, 4) dentro de CONCAT() y WHERE telefono IS NOT NULL.",
          structureSkeleton:
            "SELECT nombre, CONCAT('***-', RIGHT(telefono, 4)) AS tel_parcial\nFROM clientes\nWHERE telefono IS NOT NULL;",
          solutionSql:
            "SELECT nombre, CONCAT('***-', RIGHT(telefono, 4)) AS tel_parcial\nFROM clientes\nWHERE telefono IS NOT NULL;",
          validate: validateRightReto2,
        },
        {
          id: 'right-reto-3',
          number: 3,
          title: 'Reto 3: Abreviado con LEFT y RIGHT',
          description:
            "Mostrá nombre y CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado de los productos con CHAR_LENGTH(nombre) > 10.",
          starterSql: '-- Combiná LEFT() y RIGHT()\n',
          conceptualHint: "Uní LEFT(nombre, 3), '...' y RIGHT(nombre, 3) con CONCAT().",
          structureSkeleton:
            "SELECT nombre, CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado\nFROM productos\nWHERE CHAR_LENGTH(nombre) > 10;",
          solutionSql:
            "SELECT nombre, CONCAT(LEFT(nombre, 3), '...', RIGHT(nombre, 3)) AS abreviado\nFROM productos\nWHERE CHAR_LENGTH(nombre) > 10;",
          validate: validateRightReto3,
        },
      ],
    },
  },
  {
    key: 'lower',
    path: '/campus/leccion-11-15',
    aliasPath: '/leccion-11-15',
    code: '11.15',
    title: 'Lección 11.15 · LOWER',
    subtitle: 'Minúsculas, alias LCASE, colaciones _ci, rendimiento y acentos',
    headerBadge: 'Funciones de cadena · Lección 11.15',
    config: {
      lessonHeaderLabel: 'Lección 11.15 · LOWER',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.15 completada',
      defaultQuery: "-- Convertí texto a minúsculas con LOWER() o LCASE()\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'Colación _ci e índices',
        'Acentos y NULL',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_15_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_15_completed',
      nextLesson: {
        label: 'Ir a Lección 11.16 · UPPER',
        to: '/campus/leccion-11-16',
      },
      sections: [
        {
          id: 'lower-basico',
          number: '01',
          title: 'Sintaxis y normalización visual',
          summary:
            'LOWER (alias LCASE) pasa todas las letras a minúsculas dejando números, espacios y signos intactos.',
          paragraphs: [
            'No modifica los datos guardados en la tabla: solo devuelve una copia en minúsculas. Para cambiar datos de forma permanente necesitás un UPDATE o normalizar en el momento de hacer INSERT.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'LOWER(cadena)\n-- Alias:\nLCASE(cadena)',
            },
            {
              label: 'Texto mixto',
              sql: "SELECT LOWER('HOLA MUNDO') AS saludo, LOWER('MySQL 8.0') AS version;",
            },
            {
              label: 'Nombres de productos en minúsculas',
              sql: 'SELECT nombre, LOWER(nombre) AS nombre_lower\nFROM productos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'lower-colacion',
          number: '02',
          title: 'Colación _ci y rendimiento de índices',
          summary:
            'En MySQL las colaciones por defecto (_ci) ya ignoran mayúsculas; usar LOWER en WHERE anula el índice.',
          paragraphs: [
            'La sensibilidad a mayúsculas la decide la colación de la columna (por ejemplo utf8mb4_0900_ai_ci termina en _ci = case insensitive). Envolver la columna en LOWER dentro del WHERE impide usar índices porque el índice almacena los valores originales.',
            'En cambio, aplicar LOWER al insertar (por ejemplo emails) garantiza una representación canónica y limpia.',
          ],
          examples: [
            {
              label: 'Forma eficiente con colación _ci (usa índice)',
              sql: "SELECT nombre, email\nFROM clientes\nWHERE email = 'maria.garcia@email.com';",
            },
            {
              label: 'Evitar en tablas grandes con _ci',
              sql: "SELECT nombre, email\nFROM clientes\nWHERE LOWER(email) = 'maria.garcia@email.com';",
            },
          ],
        },
        {
          id: 'lower-acentos-null',
          number: '03',
          title: 'Acentos, eñe y NULL',
          summary:
            'Conserva tildes y convierte la Ñ correctamente en utf8mb4; propaga NULL.',
          paragraphs: [
            'Si la entrada es NULL devuelve NULL. En aplicaciones multilingües conviene validar el comportamiento con la colación elegida.',
          ],
          examples: [
            {
              label: 'Caracteres en español y NULL',
              sql: "SELECT LOWER('ESPAÑA') AS pais, LOWER(NULL) AS nulo;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'lower-reto-1',
          number: 1,
          title: 'Reto 1: Primeros 5 productos en minúsculas',
          description:
            'Mostrá nombre y LOWER(nombre) AS nombre_lower para los primeros 5 productos.',
          starterSql: '-- Usá LOWER() o LCASE()\n',
          conceptualHint: 'SELECT nombre, LOWER(nombre) AS nombre_lower FROM productos LIMIT 5;',
          structureSkeleton: 'SELECT nombre, ___(nombre) AS nombre_lower\nFROM productos\nLIMIT 5;',
          solutionSql: 'SELECT nombre, LOWER(nombre) AS nombre_lower\nFROM productos\nLIMIT 5;',
          validate: validateLowerReto1,
        },
        {
          id: 'lower-reto-2',
          number: 2,
          title: "Reto 2: Convertir 'ESPAÑA'",
          description: "Usá LOWER('ESPAÑA') AS resultado para comprobar la conversión con Ñ.",
          starterSql: '-- Conserva la eñe en minúscula\n',
          conceptualHint: "SELECT LOWER('ESPAÑA') AS resultado;",
          structureSkeleton: "SELECT LOWER('___') AS resultado;",
          solutionSql: "SELECT LOWER('ESPAÑA') AS resultado;",
          validate: validateLowerReto2,
        },
        {
          id: 'lower-reto-3',
          number: 3,
          title: 'Reto 3: Búsqueda eficiente sin LOWER en WHERE',
          description:
            "Buscá nombre y email de clientes comparando directo WHERE email = 'maria.garcia@email.com' (sin envolver email en LOWER).",
          starterSql: '-- Mantené el índice activo\n',
          conceptualHint: "Escribí WHERE email = 'maria.garcia@email.com' directamente.",
          structureSkeleton:
            "SELECT nombre, email\nFROM clientes\nWHERE ___ = 'maria.garcia@email.com';",
          solutionSql:
            "SELECT nombre, email\nFROM clientes\nWHERE email = 'maria.garcia@email.com';",
          validate: validateLowerReto3,
        },
      ],
    },
  },
  {
    key: 'upper',
    path: '/campus/leccion-11-16',
    aliasPath: '/leccion-11-16',
    code: '11.16',
    title: 'Lección 11.16 · UPPER',
    subtitle: 'Mayúsculas, alias UCASE, códigos, capitalización y acentos',
    headerBadge: 'Funciones de cadena · Lección 11.16',
    config: {
      lessonHeaderLabel: 'Lección 11.16 · UPPER',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.16 completada',
      defaultQuery: "-- Convertí texto a mayúsculas con UPPER() o UCASE()\n",
      stepShortLabels: [
        'Sintaxis y códigos',
        'Capitalizar primera letra',
        'Estados y acentos',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_16_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_16_completed',
      nextLesson: {
        label: 'Ir a Lección 11.17 · TRIM',
        to: '/campus/leccion-11-17',
      },
      sections: [
        {
          id: 'upper-basico',
          number: '01',
          title: 'Sintaxis, nombres y códigos cortos',
          summary:
            'UPPER (alias UCASE) convierte todas las letras a mayúsculas sin alterar números ni puntuación.',
          paragraphs: [
            'Comparte con LOWER las mismas advertencias de colación e índices dentro de WHERE. Es muy útil para encabezados, etiquetas y códigos de categoría.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'UPPER(cadena)\n-- Alias:\nUCASE(cadena)',
            },
            {
              label: 'Clientes en mayúsculas',
              sql: 'SELECT UPPER(nombre) AS nombre_upper, UPPER(apellidos) AS apellidos_upper\nFROM clientes\nLIMIT 5;',
            },
            {
              label: 'Códigos de categoría',
              sql: 'SELECT nombre, UPPER(LEFT(nombre, 3)) AS codigo\nFROM categorias;',
            },
          ],
        },
        {
          id: 'upper-cap',
          number: '02',
          title: 'Capitalizar la primera letra',
          summary:
            'MySQL no tiene función nativa de capitalización, pero se arma con CONCAT + UPPER + LEFT + LOWER + SUBSTRING.',
          paragraphs: [
            'Esta técnica capitaliza únicamente la primera palabra de la cadena. Para un "title case" palabra por palabra conviene hacerlo en la aplicación o con una función almacenada.',
          ],
          examples: [
            {
              label: 'Primera letra mayúscula, resto minúscula',
              sql: 'SELECT nombre,\n    CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) AS capitalizado\nFROM categorias\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'upper-estados',
          number: '03',
          title: 'Etiquetas de estado y caracteres acentuados',
          summary:
            'Ideal para resaltar estados de pedidos y mantiene tildes sobre mayúsculas.',
          paragraphs: [
            'Con utf8mb4, "café español" se convierte correctamente en "CAFÉ ESPAÑOL".',
          ],
          examples: [
            {
              label: 'Estados destacados',
              sql: 'SELECT id, UPPER(estado) AS estado\nFROM pedidos\nLIMIT 5;',
            },
            {
              label: 'Acentos y eñe',
              sql: "SELECT UPPER('café español') AS resultado;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'upper-reto-1',
          number: 1,
          title: 'Reto 1: Estados de pedidos en mayúsculas',
          description:
            'Mostrá id y UPPER(estado) AS estado para los primeros 5 pedidos.',
          starterSql: '-- Usá UPPER() o UCASE()\n',
          conceptualHint: 'SELECT id, UPPER(estado) AS estado FROM pedidos LIMIT 5;',
          structureSkeleton: 'SELECT id, ___(estado) AS estado\nFROM pedidos\nLIMIT 5;',
          solutionSql: 'SELECT id, UPPER(estado) AS estado\nFROM pedidos\nLIMIT 5;',
          validate: validateUpperReto1,
        },
        {
          id: 'upper-reto-2',
          number: 2,
          title: 'Reto 2: Capitalizar las 10 categorías',
          description:
            'Mostrá nombre y capitalizado usando CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) FROM categorias.',
          starterSql: '-- Combiná CONCAT, UPPER, LEFT, LOWER y SUBSTRING\n',
          conceptualHint: 'Tomá el primer carácter con LEFT(nombre, 1) y el resto con SUBSTRING(nombre, 2).',
          structureSkeleton:
            'SELECT nombre,\n    CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) AS capitalizado\nFROM categorias;',
          solutionSql:
            'SELECT nombre,\n    CONCAT(UPPER(LEFT(nombre, 1)), LOWER(SUBSTRING(nombre, 2))) AS capitalizado\nFROM categorias;',
          validate: validateUpperReto2,
        },
        {
          id: 'upper-reto-3',
          number: 3,
          title: "Reto 3: Convertir 'café español'",
          description: "Ejecutá SELECT UPPER('café español') AS resultado;.",
          starterSql: '-- Conserva acentos sobre mayúsculas\n',
          conceptualHint: "SELECT UPPER('café español') AS resultado;",
          structureSkeleton: "SELECT UPPER('___') AS resultado;",
          solutionSql: "SELECT UPPER('café español') AS resultado;",
          validate: validateUpperReto3,
        },
      ],
    },
  },
  {
    key: 'trim',
    path: '/campus/leccion-11-17',
    aliasPath: '/leccion-11-17',
    code: '11.17',
    title: 'Lección 11.17 · TRIM',
    subtitle: 'BOTH, LEADING, TRAILING, caracteres específicos y vs LTRIM/RTRIM',
    headerBadge: 'Funciones de cadena · Lección 11.17',
    config: {
      lessonHeaderLabel: 'Lección 11.17 · TRIM',
      moduleSubtitle: 'Funciones de cadena',
      completedTitle: 'Lección 11.17 completada',
      defaultQuery: "-- Limpiá espacios y caracteres extremos con TRIM()\n",
      stepShortLabels: [
        'Sintaxis y básicos',
        'LEADING / TRAILING / BOTH',
        'Caracteres específicos',
        'LTRIM, RTRIM y errores',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_17_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_17_completed',
      nextLesson: {
        label: 'Ir a Lección 11.18 · ABS',
        to: '/campus/leccion-11-18',
      },
      sections: [
        {
          id: 'trim-basico',
          number: '01',
          title: 'Sintaxis y visualización con corchetes',
          summary:
            'TRIM elimina espacios (u otro carácter indicado) del inicio y final de una cadena.',
          paragraphs: [
            'Evita errores silenciosos donde " Madrid " no coincide con "Madrid". Envolver el resultado entre corchetes con CONCAT permite ver claramente los espacios eliminados.',
          ],
          examples: [
            {
              label: 'Sintaxis completa',
              sql: 'TRIM([{BOTH | LEADING | TRAILING} [caracter] FROM] cadena)',
            },
            {
              label: 'Comprobar el recorte',
              sql: "SELECT\n    CONCAT('[', '  espacios  ', ']') AS original,\n    CONCAT('[', TRIM('  espacios  '), ']') AS trimmed;",
            },
          ],
        },
        {
          id: 'trim-lados',
          number: '02',
          title: 'LEADING, TRAILING y BOTH',
          summary:
            'BOTH (por defecto) recorta ambos extremos; LEADING solo el inicio; TRAILING solo el final.',
          paragraphs: [
            'Elegí la variante según qué extremo quieras conservar.',
          ],
          examples: [
            {
              label: 'Comparar las tres variantes',
              sql: "SELECT\n    CONCAT('[', TRIM(LEADING FROM '  Hola  '), ']') AS leading,\n    CONCAT('[', TRIM(TRAILING FROM '  Hola  '), ']') AS trailing,\n    CONCAT('[', TRIM(BOTH FROM '  Hola  '), ']') AS both_sides;",
            },
          ],
        },
        {
          id: 'trim-chars',
          number: '03',
          title: 'Eliminar caracteres específicos',
          summary:
            'A diferencia de LTRIM/RTRIM, TRIM puede quitar asteriscos, ceros a la izquierda o puntos.',
          paragraphs: [
            'Tené en cuenta que el texto antes de FROM se interpreta como una subcadena literal exacta, no como una lista de caracteres sueltos.',
          ],
          examples: [
            {
              label: 'Ceros, puntos y asteriscos',
              sql: "SELECT\n    TRIM(BOTH '*' FROM '***Hola***') AS sin_asteriscos,\n    TRIM(LEADING '0' FROM '00042') AS sin_ceros,\n    TRIM(TRAILING '.' FROM 'Hola...') AS sin_puntos;",
            },
          ],
        },
        {
          id: 'trim-ltrim-rtrim',
          number: '04',
          title: 'TRIM vs LTRIM vs RTRIM y errores comunes',
          summary:
            'LTRIM = TRIM(LEADING FROM ...) y RTRIM = TRIM(TRAILING FROM ...), pero solo para espacios normales.',
          paragraphs: [
            'Sin especificar carácter, TRIM solo elimina el espacio ASCII (código 32): no quita tabulaciones ni saltos de línea. Para evitar penalizar índices en WHERE, lo ideal es limpiar los datos al insertar o con un UPDATE.',
          ],
          examples: [
            {
              label: 'LTRIM y RTRIM',
              sql: "SELECT\n    CONCAT('[', LTRIM('  Hola  '), ']') AS ltrim_val,\n    CONCAT('[', RTRIM('  Hola  '), ']') AS rtrim_val;",
            },
            {
              label: 'Uso en WHERE',
              sql: "SELECT nombre, precio\nFROM productos\nWHERE TRIM(nombre) = 'iPhone 15 Pro';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'trim-reto-1',
          number: 1,
          title: 'Reto 1: Quitar espacios de ambos lados',
          description: "Usá TRIM() sobre '   Hola mundo   ' para devolver 'Hola mundo'.",
          starterSql: '-- Usá TRIM()\n',
          conceptualHint: "SELECT TRIM('   Hola mundo   ') AS resultado;",
          structureSkeleton: "SELECT TRIM('   ___   ') AS resultado;",
          solutionSql: "SELECT TRIM('   Hola mundo   ') AS resultado;",
          validate: validateTrimReto1,
        },
        {
          id: 'trim-reto-2',
          number: 2,
          title: 'Reto 2: Quitar ceros a la izquierda',
          description: "Eliminá los ceros iniciales de '00042' usando TRIM(LEADING '0' FROM ...).",
          starterSql: '-- Usá LEADING\n',
          conceptualHint: "SELECT TRIM(LEADING '0' FROM '00042') AS resultado;",
          structureSkeleton: "SELECT TRIM(___ '0' FROM '00042') AS resultado;",
          solutionSql: "SELECT TRIM(LEADING '0' FROM '00042') AS resultado;",
          validate: validateTrimReto2,
        },
        {
          id: 'trim-reto-3',
          number: 3,
          title: 'Reto 3: Quitar puntos finales',
          description: "Eliminá los puntos al final de 'Hola...' usando TRIM(TRAILING '.' FROM ...).",
          starterSql: '-- Usá TRAILING\n',
          conceptualHint: "SELECT TRIM(TRAILING '.' FROM 'Hola...') AS resultado;",
          structureSkeleton: "SELECT TRIM(___ '.' FROM 'Hola...') AS resultado;",
          solutionSql: "SELECT TRIM(TRAILING '.' FROM 'Hola...') AS resultado;",
          validate: validateTrimReto3,
        },
      ],
    },
  },

  // =========================================================================
  // FUNCIONES NUMÉRICAS (11.18 – 11.24)
  // =========================================================================
  {
    key: 'abs',
    path: '/campus/leccion-11-18',
    aliasPath: '/leccion-11-18',
    code: '11.18',
    title: 'Lección 11.18 · ABS',
    subtitle: 'Valor absoluto, desviaciones, proximidad, tolerancias y MAD',
    headerBadge: 'Funciones numéricas · Lección 11.18',
    config: {
      lessonHeaderLabel: 'Lección 11.18 · ABS',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.18 completada',
      defaultQuery: '-- Calculá magnitudes sin signo con ABS()\n',
      stepShortLabels: [
        'Sintaxis y básicos',
        'Diferencia y desviación',
        'Proximidad y tolerancias',
        'NULL y MAD',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_18_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_18_completed',
      nextLesson: {
        label: 'Ir a Lección 11.19 · CEIL / CEILING',
        to: '/campus/leccion-11-19',
      },
      sections: [
        {
          id: 'abs-basico',
          number: '01',
          title: 'Sintaxis y comportamiento básico',
          summary:
            'ABS devuelve el número sin su signo: la distancia al cero en la recta numérica.',
          paragraphs: [
            'A diferencia de multiplicar por -1 (que invierte los positivos), ABS siempre devuelve un valor positivo o cero. Si el argumento es NULL, devuelve NULL.',
          ],
          examples: [
            {
              label: 'Enteros y decimales',
              sql: 'SELECT ABS(42) AS pos, ABS(-42) AS neg, ABS(0) AS cero, ABS(-3.14) AS dec;',
            },
          ],
        },
        {
          id: 'abs-diff',
          number: '02',
          title: 'Diferencia de precios y desviación respecto a objetivo',
          summary:
            'Te importa la magnitud de la diferencia, no cuál es mayor o si sobra/falta.',
          paragraphs: [
            'En un CROSS JOIN o comparación contra un objetivo de stock (por ejemplo 50), ABS evita depender del orden de la resta.',
          ],
          examples: [
            {
              label: 'Comparar dos productos con CROSS JOIN',
              sql: 'SELECT\n    p1.nombre AS producto_1,\n    p2.nombre AS producto_2,\n    p1.precio - p2.precio AS diff_con_signo,\n    ABS(p1.precio - p2.precio) AS diff_absoluta\nFROM productos p1\nCROSS JOIN productos p2\nWHERE p1.id = 1 AND p2.id = 3;',
            },
            {
              label: 'Desviación respecto a stock = 50',
              sql: 'SELECT nombre, stock, stock - 50 AS diferencia, ABS(stock - 50) AS desviacion\nFROM productos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'abs-prox',
          number: '03',
          title: 'Ordenar por proximidad y validar tolerancias',
          summary:
            'Encontrá el producto más cercano a $500 o comprobá un margen en una sola condición.',
          paragraphs: [
            'Sin ABS, los precios menores al objetivo darían negativos y aparecerían primero al ordenar.',
          ],
          examples: [
            {
              label: 'Más cercanos a 500',
              sql: 'SELECT nombre, precio, ABS(precio - 500) AS distancia_a_500\nFROM productos\nORDER BY ABS(precio - 500)\nLIMIT 5;',
            },
            {
              label: 'Validar tolerancia de ±300 respecto a 1000',
              sql: "SELECT nombre, precio, ABS(precio - 1000) AS desviacion,\n    CASE WHEN ABS(precio - 1000) <= 300 THEN 'Dentro de tolerancia' ELSE 'Fuera de tolerancia' END AS estado\nFROM productos\nLIMIT 5;",
            },
          ],
        },
        {
          id: 'abs-mad',
          number: '04',
          title: 'NULL y desviación media absoluta (MAD)',
          summary:
            'Combiná ABS con AVG y una subconsulta para medir dispersión robusta.',
          paragraphs: [
            'Si una columna puede ser NULL, protegela con IFNULL o COALESCE antes de aplicar ABS.',
          ],
          examples: [
            {
              label: 'Desviación media absoluta de precios',
              sql: 'SELECT ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media\nFROM productos;',
            },
            {
              label: 'ABS con NULL',
              sql: 'SELECT ABS(NULL) AS resultado;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'abs-reto-1',
          number: 1,
          title: 'Reto 1: Desviación respecto a stock 50',
          description:
            'Mostrá nombre, stock y ABS(stock - 50) AS desviacion para los primeros 5 productos.',
          starterSql: '-- Usá ABS(stock - 50)\n',
          conceptualHint: 'SELECT nombre, stock, ABS(stock - 50) AS desviacion FROM productos LIMIT 5;',
          structureSkeleton: 'SELECT nombre, stock, ___(stock - 50) AS desviacion\nFROM productos\nLIMIT 5;',
          solutionSql: 'SELECT nombre, stock, ABS(stock - 50) AS desviacion\nFROM productos\nLIMIT 5;',
          validate: validateAbsReto1,
        },
        {
          id: 'abs-reto-2',
          number: 2,
          title: 'Reto 2: Los 3 productos más cercanos a 500',
          description:
            'Mostrá nombre, precio y ABS(precio - 500) AS distancia, ordenado por ABS(precio - 500) con LIMIT 3.',
          starterSql: '-- Ordená por distancia absoluta\n',
          conceptualHint: 'Usá ORDER BY ABS(precio - 500) LIMIT 3.',
          structureSkeleton:
            'SELECT nombre, precio, ABS(precio - 500) AS distancia\nFROM productos\nORDER BY ABS(precio - 500)\nLIMIT 3;',
          solutionSql:
            'SELECT nombre, precio, ABS(precio - 500) AS distancia\nFROM productos\nORDER BY ABS(precio - 500)\nLIMIT 3;',
          validate: validateAbsReto2,
        },
        {
          id: 'abs-reto-3',
          number: 3,
          title: 'Reto 3: Desviación media absoluta (MAD)',
          description:
            'Calculá ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media FROM productos.',
          starterSql: '-- Combiná ROUND, AVG, ABS y subconsulta\n',
          conceptualHint: 'Restá (SELECT AVG(precio) FROM productos) dentro de ABS().',
          structureSkeleton:
            'SELECT ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media\nFROM productos;',
          solutionSql:
            'SELECT ROUND(AVG(ABS(precio - (SELECT AVG(precio) FROM productos))), 2) AS desviacion_media\nFROM productos;',
          validate: validateAbsReto3,
        },
      ],
    },
  },
  {
    key: 'ceil',
    path: '/campus/leccion-11-19',
    aliasPath: '/leccion-11-19',
    code: '11.19',
    title: 'Lección 11.19 · CEIL / CEILING',
    subtitle: 'Redondeo siempre hacia arriba, negativos, paginación y empaquetado',
    headerBadge: 'Funciones numéricas · Lección 11.19',
    config: {
      lessonHeaderLabel: 'Lección 11.19 · CEIL / CEILING',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.19 completada',
      defaultQuery: '-- Redondeá hacia arriba ("techo") con CEIL()\n',
      stepShortLabels: [
        'Positivos y negativos',
        'Paginación y cajas',
        'CEIL vs FLOOR vs ROUND',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_19_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_19_completed',
      nextLesson: {
        label: 'Ir a Lección 11.20 · FLOOR',
        to: '/campus/leccion-11-20',
      },
      sections: [
        {
          id: 'ceil-basico',
          number: '01',
          title: 'Positivos y negativos en la recta numérica',
          summary:
            'CEIL (alias CEILING) devuelve el menor entero mayor o igual al número dado.',
          paragraphs: [
            'Con positivos se aleja de cero (4.001 → 5). Con negativos se acerca a cero (-4.1 → -4) porque -4 es mayor que -4.1. Solo un entero exacto permanece igual.',
          ],
          examples: [
            {
              label: 'Positivos',
              sql: 'SELECT CEIL(4.001) AS min_dec, CEIL(4.5) AS medio, CEIL(4.999) AS casi_5, CEIL(5.0) AS entero;',
            },
            {
              label: 'Negativos y NULL',
              sql: 'SELECT CEIL(-4.1) AS a, CEIL(-4.5) AS b, CEIL(-5.0) AS c, CEIL(NULL) AS nulo;',
            },
          ],
        },
        {
          id: 'ceil-casos',
          number: '02',
          title: 'Paginación, cajas e IVA sin decimales',
          summary:
            'Usá CEIL siempre que quedarte corto sea inaceptable: páginas, cajas, turnos o agentes.',
          paragraphs: [
            'Fórmula universal de paginación: CEIL(total_elementos / elementos_por_pagina).',
          ],
          examples: [
            {
              label: 'Total de páginas (4 productos por página)',
              sql: 'SELECT COUNT(*) AS total_productos, 4 AS por_pagina, CEIL(COUNT(*) / 4) AS total_paginas\nFROM productos;',
            },
            {
              label: 'Cajas de 12 unidades',
              sql: 'SELECT nombre, stock, CEIL(stock / 12) AS cajas_necesarias\nFROM productos\nLIMIT 5;',
            },
            {
              label: 'Tickets por agente',
              sql: 'SELECT 100 AS total_tickets, 7 AS agentes, CEIL(100 / 7) AS tickets_por_agente;',
            },
          ],
        },
        {
          id: 'ceil-vs',
          number: '03',
          title: 'CEIL vs FLOOR vs ROUND',
          summary:
            'CEIL siempre sube; FLOOR siempre baja; ROUND busca el más cercano.',
          paragraphs: [
            'Preguntate: "¿qué pasa si me quedo corto?". Si es inaceptable (cajas, páginas) → CEIL. Si pasarte es inaceptable (años completos) → FLOOR. Si querés aproximar → ROUND.',
          ],
          examples: [
            {
              label: 'Comparativa con 4.3 y 4.7',
              sql: 'SELECT\n    CEIL(4.3) AS ceil_43, FLOOR(4.3) AS floor_43, ROUND(4.3) AS round_43,\n    CEIL(4.7) AS ceil_47, FLOOR(4.7) AS floor_47, ROUND(4.7) AS round_47;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'ceil-reto-1',
          number: 1,
          title: 'Reto 1: Páginas necesarias para productos',
          description:
            'Calculá CEIL(COUNT(*) / 4) AS total_paginas sobre la tabla productos.',
          starterSql: '-- Usá CEIL() o CEILING()\n',
          conceptualHint: 'SELECT CEIL(COUNT(*) / 4) AS total_paginas FROM productos;',
          structureSkeleton: 'SELECT ___(COUNT(*) / 4) AS total_paginas\nFROM productos;',
          solutionSql: 'SELECT CEIL(COUNT(*) / 4) AS total_paginas\nFROM productos;',
          validate: validateCeilReto1,
        },
        {
          id: 'ceil-reto-2',
          number: 2,
          title: 'Reto 2: Cajas de 12 unidades',
          description:
            'Mostrá nombre, stock y CEIL(stock / 12) AS cajas_necesarias para los primeros 5 productos.',
          starterSql: '-- Calculá las cajas necesarias\n',
          conceptualHint: 'SELECT nombre, stock, CEIL(stock / 12) AS cajas_necesarias FROM productos LIMIT 5;',
          structureSkeleton:
            'SELECT nombre, stock, CEIL(stock / 12) AS cajas_necesarias\nFROM productos\nLIMIT 5;',
          solutionSql:
            'SELECT nombre, stock, CEIL(stock / 12) AS cajas_necesarias\nFROM productos\nLIMIT 5;',
          validate: validateCeilReto2,
        },
        {
          id: 'ceil-reto-3',
          number: 3,
          title: 'Reto 3: CEIL con número negativo',
          description: 'Ejecutá SELECT CEIL(-4.1) AS resultado;.',
          starterSql: '-- Pensá en la recta numérica\n',
          conceptualHint: '-4 es mayor que -4.1.',
          structureSkeleton: 'SELECT CEIL(-4.1) AS resultado;',
          solutionSql: 'SELECT CEIL(-4.1) AS resultado;',
          validate: validateCeilReto3,
        },
      ],
    },
  },
  {
    key: 'floor',
    path: '/campus/leccion-11-20',
    aliasPath: '/leccion-11-20',
    code: '11.20',
    title: 'Lección 11.20 · FLOOR',
    subtitle: 'Redondeo hacia abajo, buckets de precios, tiempo y vs TRUNCATE',
    headerBadge: 'Funciones numéricas · Lección 11.20',
    config: {
      lessonHeaderLabel: 'Lección 11.20 · FLOOR',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.20 completada',
      defaultQuery: '-- Redondeá hacia abajo ("suelo") con FLOOR()\n',
      stepShortLabels: [
        'Positivos y negativos',
        'Rangos y tramos',
        'Tiempo y FLOOR vs TRUNCATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_20_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_20_completed',
      nextLesson: {
        label: 'Ir a Lección 11.21 · ROUND',
        to: '/campus/leccion-11-21',
      },
      sections: [
        {
          id: 'floor-basico',
          number: '01',
          title: 'Comportamiento con positivos y negativos',
          summary:
            'FLOOR devuelve el mayor entero menor o igual al número dado (siempre hacia -∞).',
          paragraphs: [
            'Con positivos elimina decimales (4.9 → 4). Con negativos se aleja de cero (-4.1 → -5) porque -5 ≤ -4.1. No tiene alias.',
          ],
          examples: [
            {
              label: 'Positivos, negativos y NULL',
              sql: 'SELECT FLOOR(4.9) AS pos, FLOOR(-4.1) AS neg, FLOOR(-5.0) AS exacto, FLOOR(NULL) AS nulo;',
            },
          ],
        },
        {
          id: 'floor-buckets',
          number: '02',
          title: 'Rangos de precios (buckets) y tramos',
          summary:
            'Agrupá valores continuos en centenas o decenas para histogramas y descuentos por tramo.',
          paragraphs: [
            'Dividir por 100, aplicar FLOOR y multiplicar por 100 te indica al instante en qué rango cae cada precio.',
          ],
          examples: [
            {
              label: 'Agrupar precios de 100 en 100',
              sql: 'SELECT\n    FLOOR(precio / 100) * 100 AS rango_desde,\n    FLOOR(precio / 100) * 100 + 99 AS rango_hasta,\n    COUNT(*) AS total_productos\nFROM productos\nGROUP BY FLOOR(precio / 100)\nORDER BY rango_desde;',
            },
            {
              label: 'Tramos de descuento por stock',
              sql: "SELECT nombre, stock, FLOOR(stock / 10) AS tramo,\n    CASE FLOOR(stock / 10)\n        WHEN 0 THEN '0%'\n        WHEN 1 THEN '5%'\n        WHEN 2 THEN '10%'\n        WHEN 3 THEN '10%'\n        WHEN 4 THEN '10%'\n        ELSE '15%'\n    END AS descuento\nFROM productos\nLIMIT 5;",
            },
          ],
        },
        {
          id: 'floor-trunc',
          number: '03',
          title: 'Minutos a horas y FLOOR vs TRUNCATE',
          summary:
            'Con negativos, FLOOR va hacia -∞ y TRUNCATE corta hacia cero.',
          paragraphs: [
            'FLOOR(137 / 60) obtiene las horas completas (2) y MOD(137, 60) los minutos restantes (17).',
          ],
          examples: [
            {
              label: 'Convertir 137 minutos',
              sql: "SELECT 137 AS minutos_totales, FLOOR(137 / 60) AS horas, MOD(137, 60) AS minutos,\n    CONCAT(FLOOR(137 / 60), 'h ', MOD(137, 60), 'min') AS duracion;",
            },
            {
              label: 'FLOOR vs TRUNCATE con negativos',
              sql: 'SELECT\n    FLOOR(7.8) AS floor_pos, TRUNCATE(7.8, 0) AS trunc_pos,\n    FLOOR(-7.8) AS floor_neg, TRUNCATE(-7.8, 0) AS trunc_neg;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'floor-reto-1',
          number: 1,
          title: 'Reto 1: Histograma de precios de 100 en 100',
          description:
            'Mostrá FLOOR(precio / 100) * 100 AS rango_desde y COUNT(*) AS total agrupado por FLOOR(precio / 100) y ordenado por rango_desde.',
          starterSql: '-- Usá FLOOR(precio / 100) en SELECT y GROUP BY\n',
          conceptualHint: 'Dividí precio por 100 dentro de FLOOR() para armar los rangos.',
          structureSkeleton:
            'SELECT FLOOR(precio / 100) * 100 AS rango_desde, COUNT(*) AS total\nFROM productos\nGROUP BY FLOOR(precio / 100)\nORDER BY rango_desde;',
          solutionSql:
            'SELECT FLOOR(precio / 100) * 100 AS rango_desde, COUNT(*) AS total\nFROM productos\nGROUP BY FLOOR(precio / 100)\nORDER BY rango_desde;',
          validate: validateFloorReto1,
        },
        {
          id: 'floor-reto-2',
          number: 2,
          title: 'Reto 2: Convertir 137 minutos a horas y minutos',
          description:
            'Calculá FLOOR(137 / 60) AS horas y MOD(137, 60) AS minutos.',
          starterSql: '-- Combiná FLOOR() y MOD()\n',
          conceptualHint: 'SELECT FLOOR(137 / 60) AS horas, MOD(137, 60) AS minutos;',
          structureSkeleton: 'SELECT FLOOR(137 / 60) AS horas, ___(137, 60) AS minutos;',
          solutionSql: 'SELECT FLOOR(137 / 60) AS horas, MOD(137, 60) AS minutos;',
          validate: validateFloorReto2,
        },
        {
          id: 'floor-reto-3',
          number: 3,
          title: 'Reto 3: FLOOR(-4.7) vs TRUNCATE(-4.7, 0)',
          description:
            'Compará ambas funciones sobre -4.7 en un mismo SELECT.',
          starterSql: '-- Notá la diferencia con negativos\n',
          conceptualHint: 'SELECT FLOOR(-4.7) AS floor_val, TRUNCATE(-4.7, 0) AS truncate_val;',
          structureSkeleton: 'SELECT FLOOR(-4.7) AS floor_val, TRUNCATE(-4.7, 0) AS truncate_val;',
          solutionSql: 'SELECT FLOOR(-4.7) AS floor_val, TRUNCATE(-4.7, 0) AS truncate_val;',
          validate: validateFloorReto3,
        },
      ],
    },
  },
  {
    key: 'round',
    path: '/campus/leccion-11-21',
    aliasPath: '/leccion-11-21',
    code: '11.21',
    title: 'Lección 11.21 · ROUND',
    subtitle: 'Redondeo al más cercano, decimales negativos, IVA y banker’s rounding',
    headerBadge: 'Funciones numéricas · Lección 11.21',
    config: {
      lessonHeaderLabel: 'Lección 11.21 · ROUND',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.21 completada',
      defaultQuery: '-- Redondeá al valor más cercano con ROUND()\n',
      stepShortLabels: [
        'Entero y decimales',
        'Decimales negativos',
        'IVA y promedios',
        'Redondeo bancario y TRUNCATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_21_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_21_completed',
      nextLesson: {
        label: 'Ir a Lección 11.22 · TRUNCATE (función)',
        to: '/campus/leccion-11-22',
      },
      sections: [
        {
          id: 'round-basico',
          number: '01',
          title: 'Sintaxis, enteros y decimales',
          summary:
            'ROUND busca la mejor aproximación: sin 2° argumento redondea a entero; con N positivo conserva N decimales.',
          paragraphs: [
            'Es la función de redondeo más habitual para precios con IVA, porcentajes y promedios estadísticos.',
          ],
          examples: [
            {
              label: 'A entero',
              sql: 'SELECT ROUND(4.4) AS baja, ROUND(4.5) AS sube, ROUND(4.6) AS sube_tambien;',
            },
            {
              label: 'A N decimales',
              sql: 'SELECT ROUND(3.14159, 2) AS dos_dec, ROUND(3.14159, 4) AS cuatro_dec, ROUND(3.14159, 0) AS entero;',
            },
          ],
        },
        {
          id: 'round-negativos',
          number: '02',
          title: 'Decimales negativos',
          summary:
            'Con segundo argumento negativo redondea a decenas (-1), centenas (-2) o miles (-3).',
          paragraphs: [
            'Muy práctico para mostrar precios aproximados como "unos 1300" en lugar de "1299.99".',
          ],
          examples: [
            {
              label: 'Decenas, centenas y miles',
              sql: 'SELECT ROUND(1234, -1) AS decenas, ROUND(1234, -2) AS centenas, ROUND(1234, -3) AS miles;',
            },
            {
              label: 'Precios aproximados',
              sql: 'SELECT nombre, precio, ROUND(precio, -2) AS precio_aproximado\nFROM productos\nWHERE precio > 500;',
            },
          ],
        },
        {
          id: 'round-iva',
          number: '03',
          title: 'IVA, descuentos y promedios legibles',
          summary:
            'Usá ROUND(..., 2) para importes monetarios y con AVG() para estadísticas claras.',
          paragraphs: [
            'Para dinero usá 2 decimales; para porcentajes 1 o 2; para NULL devuelve NULL.',
          ],
          examples: [
            {
              label: 'Calcular IVA 21%',
              sql: 'SELECT nombre, precio, ROUND(precio * 0.21, 2) AS iva, ROUND(precio * 1.21, 2) AS precio_con_iva\nFROM productos\nLIMIT 5;',
            },
            {
              label: 'Promedios redondeados',
              sql: 'SELECT\n    ROUND(AVG(precio), 2) AS precio_medio,\n    ROUND(AVG(stock), 0) AS stock_medio,\n    ROUND(AVG(precio) / MAX(precio) * 100, 1) AS pct_del_maximo\nFROM productos;',
            },
          ],
        },
        {
          id: 'round-bankers',
          number: '04',
          title: 'Redondeo bancario y ROUND vs TRUNCATE',
          summary:
            'En valores DECIMAL exactos en .5, MySQL puede usar redondeo al par para evitar sesgo estadístico.',
          paragraphs: [
            'En cambio, con DOUBLE/FLOAT puede variar por representación binaria. Y recordá la diferencia clave frente a TRUNCATE: ROUND(3.999, 2) da 4.00 mientras TRUNCATE(3.999, 2) corta en 3.99.',
          ],
          examples: [
            {
              label: 'ROUND vs TRUNCATE',
              sql: 'SELECT ROUND(3.999, 2) AS round_val, TRUNCATE(3.999, 2) AS truncate_val, ROUND(NULL, 2) AS nulo;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'round-reto-1',
          number: 1,
          title: 'Reto 1: Precio con IVA redondeado',
          description:
            'Mostrá nombre, precio y ROUND(precio * 1.21, 2) AS precio_con_iva para los primeros 5 productos.',
          starterSql: '-- Usá ROUND(..., 2)\n',
          conceptualHint: 'Multiplicá precio * 1.21 dentro de ROUND(..., 2).',
          structureSkeleton:
            'SELECT nombre, precio, ROUND(precio * 1.21, 2) AS precio_con_iva\nFROM productos\nLIMIT 5;',
          solutionSql:
            'SELECT nombre, precio, ROUND(precio * 1.21, 2) AS precio_con_iva\nFROM productos\nLIMIT 5;',
          validate: validateRoundReto1,
        },
        {
          id: 'round-reto-2',
          number: 2,
          title: 'Reto 2: Redondear 1234 a centenas',
          description: 'Usá ROUND(1234, -2) AS centenas para obtener 1200.',
          starterSql: '-- Segundo argumento negativo\n',
          conceptualHint: 'SELECT ROUND(1234, -2) AS centenas;',
          structureSkeleton: 'SELECT ROUND(1234, ___) AS centenas;',
          solutionSql: 'SELECT ROUND(1234, -2) AS centenas;',
          validate: validateRoundReto2,
        },
        {
          id: 'round-reto-3',
          number: 3,
          title: 'Reto 3: Precio promedio legible',
          description: 'Calculá ROUND(AVG(precio), 2) AS precio_medio FROM productos.',
          starterSql: '-- Combiná ROUND y AVG\n',
          conceptualHint: 'SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
          structureSkeleton: 'SELECT ROUND(___(precio), 2) AS precio_medio\nFROM productos;',
          solutionSql: 'SELECT ROUND(AVG(precio), 2) AS precio_medio\nFROM productos;',
          validate: validateRoundReto3,
        },
      ],
    },
  },
  {
    key: 'truncate-fn',
    path: '/campus/leccion-11-22',
    aliasPath: '/leccion-11-22',
    code: '11.22',
    title: 'Lección 11.22 · TRUNCATE (función)',
    subtitle: 'Cortar sin redondear, decimales obligatorios, descuentos y negativos',
    headerBadge: 'Funciones numéricas · Lección 11.22',
    config: {
      lessonHeaderLabel: 'Lección 11.22 · TRUNCATE (función)',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.22 completada',
      defaultQuery: '-- Cortá decimales sin redondear con TRUNCATE(n, d)\n',
      stepShortLabels: [
        'Diferencia con ROUND',
        'Decimales y negativos',
        'Precios y descuentos',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_22_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_22_completed',
      nextLesson: {
        label: 'Ir a Lección 11.23 · MOD',
        to: '/campus/leccion-11-23',
      },
      sections: [
        {
          id: 'trunc-basico',
          number: '01',
          title: 'Sintaxis y diferencia clave con ROUND',
          summary:
            'A diferencia de ROUND, el segundo argumento es obligatorio y TRUNCATE nunca redondea hacia arriba.',
          paragraphs: [
            'No confundas esta función numérica con la sentencia TRUNCATE TABLE (que vacía una tabla). Es ideal cuando querés garantizar que el resultado nunca exceda al valor original.',
          ],
          examples: [
            {
              label: 'TRUNCATE vs ROUND',
              sql: 'SELECT\n    TRUNCATE(3.999, 2) AS truncado_1,\n    ROUND(3.999, 2) AS redondeado_1,\n    TRUNCATE(2.789, 1) AS truncado_2,\n    ROUND(2.789, 1) AS redondeado_2;',
            },
          ],
        },
        {
          id: 'trunc-dec',
          number: '02',
          title: 'Positivos, cero, negativos y NULL',
          summary:
            'Con negativos reemplaza dígitos por ceros a la izquierda; con números negativos corta hacia cero.',
          paragraphs: [
            'Compará TRUNCATE(-4.7, 0) = -4 frente a FLOOR(-4.7) = -5.',
          ],
          examples: [
            {
              label: 'Distintas precisiones',
              sql: 'SELECT\n    TRUNCATE(1234.5678, 3) AS tres_dec,\n    TRUNCATE(1234.5678, 2) AS dos_dec,\n    TRUNCATE(1234.5678, 0) AS entero,\n    TRUNCATE(1234.5678, -2) AS centenas;',
            },
            {
              label: 'Con negativos y NULL',
              sql: 'SELECT\n    TRUNCATE(-4.7, 0) AS trunc_neg,\n    FLOOR(-4.7) AS floor_neg,\n    TRUNCATE(NULL, 2) AS nulo;',
            },
          ],
        },
        {
          id: 'trunc-casos',
          number: '03',
          title: 'Truncar precios y descuentos sin exceder',
          summary:
            'Útil en comisiones, conversiones de moneda y descuentos donde no se debe redondear a favor o en contra.',
          paragraphs: [
            'Al truncar el descuento en lugar de redondearlo, el descuento nunca supera el porcentaje pactado.',
          ],
          examples: [
            {
              label: 'Precios sin céntimos',
              sql: 'SELECT nombre, precio, TRUNCATE(precio, 0) AS sin_centavos, TRUNCATE(precio, 1) AS un_dec\nFROM productos\nLIMIT 5;',
            },
            {
              label: 'Descuento del 10% truncado',
              sql: 'SELECT nombre, precio, TRUNCATE(precio * 0.10, 2) AS descuento_10_pct,\n    precio - TRUNCATE(precio * 0.10, 2) AS precio_final\nFROM productos\nLIMIT 3;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'trunc-reto-1',
          number: 1,
          title: 'Reto 1: Comparar TRUNCATE y ROUND sobre 3.999',
          description:
            'Ejecutá un SELECT con TRUNCATE(3.999, 2) AS truncado y ROUND(3.999, 2) AS redondeado.',
          starterSql: '-- Dos columnas en el mismo SELECT\n',
          conceptualHint: 'SELECT TRUNCATE(3.999, 2) AS truncado, ROUND(3.999, 2) AS redondeado;',
          structureSkeleton: 'SELECT TRUNCATE(3.999, 2) AS truncado, ROUND(3.999, 2) AS redondeado;',
          solutionSql: 'SELECT TRUNCATE(3.999, 2) AS truncado, ROUND(3.999, 2) AS redondeado;',
          validate: validateTruncateFnReto1,
        },
        {
          id: 'trunc-reto-2',
          number: 2,
          title: 'Reto 2: Descuento del 10% truncado',
          description:
            'Mostrá nombre, precio y TRUNCATE(precio * 0.10, 2) AS descuento para los primeros 3 productos.',
          starterSql: '-- Usá TRUNCATE(..., 2)\n',
          conceptualHint: 'SELECT nombre, precio, TRUNCATE(precio * 0.10, 2) AS descuento FROM productos LIMIT 3;',
          structureSkeleton:
            'SELECT nombre, precio, TRUNCATE(precio * 0.10, 2) AS descuento\nFROM productos\nLIMIT 3;',
          solutionSql:
            'SELECT nombre, precio, TRUNCATE(precio * 0.10, 2) AS descuento\nFROM productos\nLIMIT 3;',
          validate: validateTruncateFnReto2,
        },
        {
          id: 'trunc-reto-3',
          number: 3,
          title: 'Reto 3: Truncar 1678 a centenas',
          description: 'Usá TRUNCATE(1678, -2) AS truncado (debe devolver 1600).',
          starterSql: '-- Segundo argumento negativo\n',
          conceptualHint: 'SELECT TRUNCATE(1678, -2) AS truncado;',
          structureSkeleton: 'SELECT TRUNCATE(1678, ___) AS truncado;',
          solutionSql: 'SELECT TRUNCATE(1678, -2) AS truncado;',
          validate: validateTruncateFnReto3,
        },
      ],
    },
  },
  {
    key: 'mod',
    path: '/campus/leccion-11-23',
    aliasPath: '/leccion-11-23',
    code: '11.23',
    title: 'Lección 11.23 · MOD',
    subtitle: 'Resto de división, operador %, par/impar, grupos cíclicos y divisor 0',
    headerBadge: 'Funciones numéricas · Lección 11.23',
    config: {
      lessonHeaderLabel: 'Lección 11.23 · MOD',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.23 completada',
      defaultQuery: '-- Calculá el resto de una división con MOD() o %\n',
      stepShortLabels: [
        'Sintaxis y %',
        'Par / impar y zebra',
        'Grupos cíclicos',
        'Cero, decimales y negativos',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_23_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_23_completed',
      nextLesson: {
        label: 'Ir a Lección 11.24 · RAND',
        to: '/campus/leccion-11-24',
      },
      sections: [
        {
          id: 'mod-basico',
          number: '01',
          title: 'Tres formas equivalentes de calcular el módulo',
          summary:
            'MOD(a, b), a % b y a MOD b devuelven exactamente el mismo resto.',
          paragraphs: [
            'Cuando la división es exacta el resto es 0: así se verifica divisibilidad.',
          ],
          examples: [
            {
              label: 'Ejemplos básicos y operador %',
              sql: 'SELECT\n    MOD(10, 3) AS diez_entre_3,\n    MOD(10, 5) AS diez_entre_5,\n    17 % 5 AS con_operador,\n    MOD(17, 5) AS con_funcion;',
            },
          ],
        },
        {
          id: 'mod-par',
          number: '02',
          title: 'Par/impar y filas alternas (zebra striping)',
          summary:
            'MOD(id, 2) = 0 identifica pares y permite alternar colores o estilos.',
          paragraphs: [
            'Aunque hoy los colores alternos se hacen en CSS, el patrón sigue siendo clave en migraciones, lógica cíclica y reportes.',
          ],
          examples: [
            {
              label: 'Par o impar',
              sql: "SELECT id, nombre, MOD(id, 2) AS resto,\n    CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo\nFROM productos\nLIMIT 6;",
            },
            {
              label: 'Color alterno de fila',
              sql: "SELECT id, nombre, precio,\n    CASE WHEN MOD(id, 2) = 0 THEN '#f0f0f0' ELSE '#ffffff' END AS color_fondo\nFROM productos\nLIMIT 4;",
            },
          ],
        },
        {
          id: 'mod-grupos',
          number: '03',
          title: 'Distribuir elementos en N grupos cíclicos',
          summary:
            'MOD(id - 1, N) + 1 reparte filas de forma equitativa entre N grupos (1..N).',
          paragraphs: [
            'Perfecto para turnos rotativos, balanceo de tareas o particiones.',
          ],
          examples: [
            {
              label: 'Repartir en 3 grupos',
              sql: 'SELECT nombre, MOD(id - 1, 3) + 1 AS grupo\nFROM productos\nLIMIT 9;',
            },
          ],
        },
        {
          id: 'mod-edge',
          number: '04',
          title: 'Divisor 0, decimales y negativos',
          summary:
            'Dividir por 0 devuelve NULL sin error; con negativos el signo sigue al dividendo.',
          paragraphs: [
            'MOD también funciona con valores decimales como MOD(10.5, 3) = 1.5.',
          ],
          examples: [
            {
              label: 'Casos especiales',
              sql: 'SELECT\n    MOD(10, 0) AS entre_cero,\n    MOD(10.5, 3) AS decimal_mod,\n    MOD(-10, 3) AS neg_pos,\n    MOD(10, -3) AS pos_neg;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'mod-reto-1',
          number: 1,
          title: 'Reto 1: Clasificar productos en Par o Impar',
          description:
            "Mostrá id, nombre y CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo para los primeros 6 productos.",
          starterSql: '-- Usá MOD(id, 2) o id % 2\n',
          conceptualHint: "Si el resto al dividir por 2 es 0, es 'Par'; si no, 'Impar'.",
          structureSkeleton:
            "SELECT id, nombre,\n    CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo\nFROM productos\nLIMIT 6;",
          solutionSql:
            "SELECT id, nombre,\n    CASE WHEN MOD(id, 2) = 0 THEN 'Par' ELSE 'Impar' END AS tipo\nFROM productos\nLIMIT 6;",
          validate: validateModReto1,
        },
        {
          id: 'mod-reto-2',
          number: 2,
          title: 'Reto 2: Distribuir 9 productos en 3 grupos',
          description:
            'Mostrá nombre y MOD(id - 1, 3) + 1 AS grupo para los primeros 9 productos.',
          starterSql: '-- Fórmula cíclica 1..3\n',
          conceptualHint: 'SELECT nombre, MOD(id - 1, 3) + 1 AS grupo FROM productos LIMIT 9;',
          structureSkeleton:
            'SELECT nombre, MOD(id - 1, 3) + 1 AS grupo\nFROM productos\nLIMIT 9;',
          solutionSql:
            'SELECT nombre, MOD(id - 1, 3) + 1 AS grupo\nFROM productos\nLIMIT 9;',
          validate: validateModReto2,
        },
        {
          id: 'mod-reto-3',
          number: 3,
          title: 'Reto 3: Comprobar MOD(10, 0)',
          description: 'Ejecutá SELECT MOD(10, 0) AS resultado; y observá que devuelve NULL.',
          starterSql: '-- No genera error\n',
          conceptualHint: 'SELECT MOD(10, 0) AS resultado;',
          structureSkeleton: 'SELECT MOD(10, 0) AS resultado;',
          solutionSql: 'SELECT MOD(10, 0) AS resultado;',
          validate: validateModReto3,
        },
      ],
    },
  },
  {
    key: 'rand',
    path: '/campus/leccion-11-24',
    aliasPath: '/leccion-11-24',
    code: '11.24',
    title: 'Lección 11.24 · RAND',
    subtitle: 'Números aleatorios, rangos, ORDER BY RAND(), semillas y seguridad',
    headerBadge: 'Funciones numéricas · Lección 11.24',
    config: {
      lessonHeaderLabel: 'Lección 11.24 · RAND',
      moduleSubtitle: 'Funciones numéricas',
      completedTitle: 'Lección 11.24 completada',
      defaultQuery: '-- Generá valores aleatorios con RAND()\n',
      stepShortLabels: [
        'Básico y rangos',
        'Filas al azar y rendimiento',
        'Semillas y datos de prueba',
        'Seguridad',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_24_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_24_completed',
      nextLesson: {
        label: 'Ir a Lección 12.0 · Introducción a las vistas',
        to: '/campus/leccion-12-0',
      },
      sections: [
        {
          id: 'rand-basico',
          number: '01',
          title: 'Sintaxis y generación en rangos',
          summary:
            'RAND() devuelve un número decimal en [0, 1). Con FLOOR podés mapearlo a cualquier rango entero.',
          paragraphs: [
            'Fórmula general para enteros entre min y max inclusive: FLOOR(RAND() * (max - min + 1)) + min.',
          ],
          examples: [
            {
              label: 'Tres valores aleatorios distintos',
              sql: 'SELECT RAND() AS primero, RAND() AS segundo, RAND() AS tercero;',
            },
            {
              label: 'Dado (1 a 6) y decimal (10 a 50)',
              sql: 'SELECT FLOOR(RAND() * 6) + 1 AS dado, ROUND(RAND() * 40 + 10, 2) AS precio_aleatorio;',
            },
          ],
        },
        {
          id: 'rand-rows',
          number: '02',
          title: 'Filas al azar y cuidado con el rendimiento',
          summary:
            'ORDER BY RAND() LIMIT N es práctico en tablas pequeñas, pero muy costoso con millones de filas.',
          paragraphs: [
            'Para ordenar aleatoriamente, MySQL genera un número para cada fila y ordena toda la tabla antes de aplicar LIMIT. En tablas grandes con IDs consecutivos conviene generar un ID aleatorio y buscar con WHERE id >= ... ORDER BY id LIMIT 1.',
          ],
          examples: [
            {
              label: '3 productos al azar',
              sql: 'SELECT nombre, precio\nFROM productos\nORDER BY RAND()\nLIMIT 3;',
            },
            {
              label: 'Alternativa eficiente (1 fila)',
              sql: 'SELECT * FROM productos\nWHERE id >= FLOOR(RAND() * (SELECT MAX(id) FROM productos)) + 1\nORDER BY id\nLIMIT 1;',
            },
          ],
        },
        {
          id: 'rand-seed',
          number: '03',
          title: 'Semillas reproducibles y datos de prueba',
          summary:
            'RAND(semilla) produce siempre el mismo resultado para tests y demos reproducibles.',
          paragraphs: [
            'También podés generar fechas aleatorias con DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 365) DAY) o descuentos aleatorios de 5%, 10%, 15% o 20%.',
          ],
          examples: [
            {
              label: 'Con semilla fija vs sin semilla',
              sql: 'SELECT RAND(42) AS reproducible, RAND() AS aleatorio;',
            },
            {
              label: 'Fecha aleatoria en el último año',
              sql: 'SELECT DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 365) DAY) AS fecha_aleatoria;',
            },
            {
              label: 'Ruleta de descuentos',
              sql: 'SELECT nombre, precio, FLOOR(RAND() * 4 + 1) * 5 AS descuento_pct\nFROM productos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'rand-sec',
          number: '04',
          title: 'Consideraciones de seguridad',
          summary:
            'RAND() es un generador pseudoaleatorio (PRNG): NO lo uses para contraseñas, tokens ni claves.',
          paragraphs: [
            'Para valores sensibles de seguridad usá RANDOM_BYTES() en MySQL o las utilidades criptográficas seguras del lenguaje de tu aplicación.',
          ],
          examples: [
            {
              label: 'Entero entre 50 y 150',
              sql: 'SELECT FLOOR(RAND() * 101) + 50 AS numero_50_a_150;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'rand-reto-1',
          number: 1,
          title: 'Reto 1: Simular un dado de 6 caras',
          description:
            'Generá un entero aleatorio entre 1 y 6 usando FLOOR(RAND() * 6) + 1 AS dado.',
          starterSql: '-- Usá FLOOR() y RAND()\n',
          conceptualHint: 'SELECT FLOOR(RAND() * 6) + 1 AS dado;',
          structureSkeleton: 'SELECT FLOOR(RAND() * ___) + 1 AS dado;',
          solutionSql: 'SELECT FLOOR(RAND() * 6) + 1 AS dado;',
          validate: validateRandReto1,
        },
        {
          id: 'rand-reto-2',
          number: 2,
          title: 'Reto 2: 3 productos aleatorios',
          description:
            'Mostrá nombre y precio de 3 productos al azar usando ORDER BY RAND() LIMIT 3.',
          starterSql: '-- Usá ORDER BY RAND()\n',
          conceptualHint: 'SELECT nombre, precio FROM productos ORDER BY RAND() LIMIT 3;',
          structureSkeleton:
            'SELECT nombre, precio\nFROM productos\nORDER BY ___\nLIMIT 3;',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nORDER BY RAND()\nLIMIT 3;',
          validate: validateRandReto2,
        },
        {
          id: 'rand-reto-3',
          number: 3,
          title: 'Reto 3: Número reproducible con semilla',
          description:
            'Ejecutá SELECT RAND(42) AS reproducible; para obtener siempre el mismo valor.',
          starterSql: '-- Pasá una semilla entera a RAND()\n',
          conceptualHint: 'SELECT RAND(42) AS reproducible;',
          structureSkeleton: 'SELECT RAND(___) AS reproducible;',
          solutionSql: 'SELECT RAND(42) AS reproducible;',
          validate: validateRandReto3,
        },
      ],
    },
  },
];
