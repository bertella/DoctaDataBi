import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import type { SqlExecutionResult, SqlSuccessResult } from './sqlEngine';
import type { ChallengeValidationResult } from './challengeValidator';

function makeIntroValidator(opts: {
  label: string;
  regex: RegExp;
  failMsg: string;
  successFeedback: string;
  emptyHint: string;
  checkRows?: (res: SqlSuccessResult) => boolean;
}) {
  return (
    sql: string,
    result: SqlExecutionResult,
    priorFailedAttempts = 0
  ): ChallengeValidationResult => {
    const clean = sql
      .replace(/--[^\n]*/g, '')
      .replace(/#[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim();

    if (!clean) {
      return {
        passed: false,
        checks: [{ label: 'Consulta ingresada', ok: false }],
        feedback: opts.emptyHint,
        hintLevel: priorFailedAttempts >= 1 ? 2 : 1,
      };
    }

    const patternOk = opts.regex.test(clean);
    const execOk = result.ok && result.kind === 'rows';
    const rowsOk = execOk && (!opts.checkRows || opts.checkRows(result));

    if (patternOk && execOk && rowsOk) {
      return {
        passed: true,
        checks: [
          { label: opts.label, ok: true },
          { label: 'Ejecución sin errores', ok: true },
        ],
        feedback: opts.successFeedback,
      };
    }

    return {
      passed: false,
      checks: [
        { label: opts.label, ok: patternOk },
        { label: 'Ejecución sin errores', ok: execOk },
      ],
      feedback: !execOk
        ? result.ok
          ? 'Se esperaba una consulta SELECT.'
          : result.error
        : opts.failMsg,
      hintLevel: priorFailedAttempts >= 1 ? 3 : 1,
    };
  };
}

export interface FunctionsIntroLessonMeta {
  key: 'intro';
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const FUNCTIONS_INTRO_LESSON: FunctionsIntroLessonMeta = {
  key: 'intro',
  path: '/campus/leccion-11-0',
  aliasPath: '/leccion-11-0',
  code: '11.0',
  title: 'Lección 11.0 · Introducción a las funciones',
  subtitle: 'Qué son, para qué sirven: del sistema vs definidas por el usuario',
  headerBadge: 'Funciones · Introducción',
  config: {
    lessonHeaderLabel: 'Lección 11.0 · Introducción a las funciones',
    moduleSubtitle: 'Funciones',
    completedTitle: 'Introducción completada',
    defaultQuery: '-- Probá cómo una función recibe datos y devuelve un resultado\n',
    stepShortLabels: [
      '¿Qué es una función?',
      '¿Para qué sirven?',
      'Sistema vs usuario',
      'Hoja de ruta',
      'Práctica rápida',
    ],
    storageKeyChallenges: 'doctadatabi_lesson_11_0_challenges',
    storageKeyCompleted: 'doctadatabi_lesson_11_0_completed',
    nextLesson: {
      label: 'Ir a Lección 11.1 · Intro y COUNT',
      to: '/campus/leccion-11-1',
    },
    sections: [
      {
        id: 'que-es-funcion',
        number: '01',
        title: '¿Qué es una función en SQL?',
        summary:
          'Un bloque de lógica reutilizable que recibe valores de entrada (argumentos), realiza una operación y devuelve un resultado.',
        paragraphs: [
          'Pensá en una función como una pequeña máquina con nombre propio: vos le pasás un dato (un texto, un número, una fecha o una columna completa), ella ejecuta una tarea concreta por dentro y te devuelve el resultado listo para usar en tu consulta.',
          'Algunas funciones no necesitan argumentos (como NOW() o CURDATE()), otras reciben uno (como UPPER(nombre) o ABS(-5)) y otras varios (como CONCAT(nombre, \' \', apellidos) o ROUND(precio, 2)).',
        ],
        examples: [
          {
            label: 'Entrada → proceso → salida',
            sql: "SELECT\n    UPPER('hola') AS texto_transformado,\n    ROUND(19.987, 2) AS numero_redondeado,\n    CURDATE() AS fecha_actual;",
          },
        ],
      },
      {
        id: 'para-que-sirven',
        number: '02',
        title: '¿Para qué sirven y por qué las usamos?',
        summary:
          'Te permiten transformar, limpiar, calcular, resumir y analizar datos directamente en la base de datos sin repetir código.',
        paragraphs: [
          '1) Transformar y limpiar texto: unir nombres, pasar a mayúsculas o minúsculas, quitar espacios sobrantes, medir longitudes o enmascarar emails y teléfonos.',
          '2) Hacer cálculos precisos: redondear precios con IVA, truncar descuentos, calcular diferencias absolutas, paginaciones o restos de división.',
          '3) Trabajar con fechas: obtener la fecha actual, extraer año/mes/día y medir cuántos días pasaron entre dos momentos.',
          '4) Resumir y reportar información: contar registros, sumar ingresos, sacar promedios y encontrar mínimos y máximos en una sola consulta.',
        ],
        examples: [
          {
            label: 'Combinar varias funciones en una consulta real',
            sql: "SELECT\n    UPPER(LEFT(nombre, 3)) AS codigo,\n    CONCAT(nombre, ' - $', ROUND(precio * 1.21, 2)) AS etiqueta_con_iva\nFROM productos\nLIMIT 5;",
          },
        ],
      },
      {
        id: 'sistema-vs-usuario',
        number: '03',
        title: 'Funciones del sistema vs. funciones definidas por el usuario',
        summary:
          'Primero dominamos las funciones que ya vienen incorporadas en MySQL; más adelante veremos cómo crear las tuyas propias.',
        paragraphs: [
          'En SQL existen dos grandes orígenes para las funciones:',
          '• Funciones del sistema (integradas / built-in): ya vienen instaladas y listas para usar en MySQL. Son rápidas, estándar y resuelven la enorme mayoría de las tareas diarias de análisis, limpieza y cálculo. En todo este bloque práctico vamos a recorrer estas funciones del sistema.',
          '• Funciones definidas por el usuario (UDF / CREATE FUNCTION): cuando una regla de negocio es muy específica de tu empresa o proyecto y no existe una función integrada que la resuelva, podés programar tu propia función reutilizable. Una vez que domines las funciones del sistema, en la etapa siguiente vamos a aprender a crear y usar funciones definidas por el usuario.',
        ],
        examples: [
          {
            label: 'Ejemplo de funciones del sistema en acción',
            sql: 'SELECT\n    COUNT(*) AS total_productos,\n    ROUND(AVG(precio), 2) AS precio_promedio,\n    MAX(precio) AS precio_maximo\nFROM productos;',
          },
        ],
      },
      {
        id: 'hoja-de-ruta',
        number: '04',
        title: 'Cómo vamos a recorrer esta sección',
        summary:
          'Cuatro grupos de funciones del sistema antes de dar el salto a funciones personalizadas.',
        paragraphs: [
          '1) Funciones de agregación (11.1–11.6): COUNT, SUM, AVG, MIN, MAX y GROUP_CONCAT para resumir múltiples filas.',
          '2) Funciones de fecha y hora (11.7–11.9): NOW, CURDATE, DATE, DATEDIFF, YEAR, MONTH y DAY.',
          '3) Funciones de cadena (11.10–11.17): CONCAT, LENGTH, CHAR_LENGTH, LEFT, RIGHT, LOWER, UPPER y TRIM.',
          '4) Funciones numéricas (11.18–11.24): ABS, CEIL/CEILING, FLOOR, ROUND, TRUNCATE, MOD y RAND.',
          'Cuando termines estos cuatro bloques vas a contar con una base sólida para pasar al siguiente nivel: escribir tus propias funciones definidas por el usuario.',
        ],
        examples: [
          {
            label: 'Ver versión del motor y base activa (funciones del sistema)',
            sql: 'SELECT VERSION() AS motor, DATABASE() AS base_activa, NOW() AS momento;',
          },
        ],
      },
    ],
    challenges: [
      {
        id: 'intro-fn-reto-1',
        number: 1,
        title: 'Reto 1: Una función sin argumentos',
        description:
          'Ejecutá SELECT CURDATE() AS hoy; para obtener la fecha del sistema.',
        starterSql: '-- Las funciones sin argumentos igual llevan paréntesis ()\n',
        conceptualHint: 'Escribí CURDATE() seguido del alias AS hoy.',
        structureSkeleton: 'SELECT ___() AS hoy;',
        solutionSql: 'SELECT CURDATE() AS hoy;',
        validate: makeIntroValidator({
          label: 'Usa CURDATE()',
          regex: /\bcurdate\s*\(\s*\)/i,
          failMsg: 'Escribí SELECT CURDATE() AS hoy;',
          successFeedback:
            '¡Perfecto! Acabás de invocar una función del sistema sin argumentos.',
          emptyHint: 'Ejecutá SELECT CURDATE() AS hoy;',
        }),
      },
      {
        id: 'intro-fn-reto-2',
        number: 2,
        title: 'Reto 2: Transformar un dato por fila',
        description:
          'Mostrá nombre y UPPER(nombre) AS nombre_mayus de los primeros 5 productos.',
        starterSql: '-- Pasá la columna nombre como argumento\n',
        conceptualHint: 'SELECT nombre, UPPER(nombre) AS nombre_mayus FROM productos LIMIT 5;',
        structureSkeleton:
          'SELECT nombre, ___(nombre) AS nombre_mayus\nFROM productos\nLIMIT 5;',
        solutionSql:
          'SELECT nombre, UPPER(nombre) AS nombre_mayus\nFROM productos\nLIMIT 5;',
        validate: makeIntroValidator({
          label: 'Usa UPPER(nombre) con LIMIT 5',
          regex: /\bupper\s*\(\s*nombre\s*\)/i,
          failMsg: 'Mostrá nombre y UPPER(nombre) desde productos con LIMIT 5.',
          successFeedback:
            '¡Excelente! Así operan las funciones escalares: reciben un valor y devuelven uno transformado por cada fila.',
          emptyHint: 'SELECT nombre, UPPER(nombre) AS nombre_mayus FROM productos LIMIT 5;',
          checkRows: (res) => res.rows.length === 5,
        }),
      },
      {
        id: 'intro-fn-reto-3',
        number: 3,
        title: 'Reto 3: Resumir varias filas en un resultado',
        description:
          'Calculá cuántos productos hay (COUNT(*) AS total) y el precio promedio redondeado (ROUND(AVG(precio), 2) AS promedio) desde productos.',
        starterSql: '-- Combiná COUNT, ROUND y AVG\n',
        conceptualHint:
          'SELECT COUNT(*) AS total, ROUND(AVG(precio), 2) AS promedio FROM productos;',
        structureSkeleton:
          'SELECT COUNT(*) AS total, ROUND(AVG(precio), 2) AS promedio\nFROM productos;',
        solutionSql:
          'SELECT COUNT(*) AS total, ROUND(AVG(precio), 2) AS promedio\nFROM productos;',
        validate: makeIntroValidator({
          label: 'Combina COUNT(*), ROUND() y AVG()',
          regex: /(?=[\s\S]*\bcount\s*\(\s*\*\s*\))(?=[\s\S]*\bround\s*\()(?=[\s\S]*\bavg\s*\()/i,
          failMsg:
            'Incluí COUNT(*) AS total y ROUND(AVG(precio), 2) AS promedio FROM productos;',
          successFeedback:
            '¡Listo para empezar! Ya combinaste funciones de agregación y numéricas del sistema.',
          emptyHint:
            'SELECT COUNT(*) AS total, ROUND(AVG(precio), 2) AS promedio FROM productos;',
          checkRows: (res) => res.rows.length === 1,
        }),
      },
    ],
  },
};
