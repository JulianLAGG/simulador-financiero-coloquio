/**
 * calculations.js
 * -------------------------------------------------------------------------
 * Módulo puro de lógica matemática financiera (sin dependencias del DOM).
 * Diseñado para ser inspeccionado fácilmente durante la defensa oral y
 * verificado de forma automatizada en Node.js y en el navegador.
 *
 * Modelos implementados:
 *  - Módulo A: Régimen de Interés Simple
 *  - Módulo B: Régimen de Interés Compuesto
 *  - Módulo C: Sistemas de Amortización (Francés y Alemán)
 *  - Módulo D: Comparación Global y Métricas de Decisión
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FinancialMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  /** Parámetros del Caso Base (Coloquio Integrador) */
  const DEFAULT_PARAMS = Object.freeze({
    capital: 2500000,
    tasaMensualPct: 4, // 4% efectivo mensual (TNA 48%)
    plazo: 12,         // 12 meses
  });

  /** Límites permitidos para los controles interactivos */
  const PARAM_LIMITS = Object.freeze({
    capital: { min: 100000, max: 20000000, step: 50000 },
    tasaMensualPct: { min: 0, max: 15, step: 0.25 },
    plazo: { min: 1, max: 60, step: 1 },
  });

  const numberFormatterCache = new Map();

  /**
   * Elimina el cero negativo (-0) y residuos numéricos infinitesimales.
   * @param {number} value
   * @returns {number}
   */
  function sanitizeZero(value) {
    if (!Number.isFinite(value) || Math.abs(value) < 1e-7) {
      return 0;
    }
    return value;
  }

  /**
   * Obtiene un Intl.NumberFormat cacheado en formato argentino (es-AR).
   * @param {number} decimals
   * @returns {Intl.NumberFormat}
   */
  function getArFormatter(decimals) {
    if (!numberFormatterCache.has(decimals)) {
      numberFormatterCache.set(
        decimals,
        new Intl.NumberFormat('es-AR', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      );
    }
    return numberFormatterCache.get(decimals);
  }

  /**
   * Formatea un importe en pesos argentinos: ej. $2.500.000,00
   * @param {number} value
   * @param {number} [decimals=2]
   * @returns {string}
   */
  function formatCurrency(value, decimals = 2) {
    const clean = sanitizeZero(value);
    const rounded = Math.abs(clean) < Math.pow(10, -(decimals + 1)) ? 0 : clean;
    const sign = rounded < 0 ? '-' : '';
    const formatted = getArFormatter(decimals).format(Math.abs(rounded));
    return `${sign}$${formatted}`;
  }

  /**
   * Formatea un número compacto para ejes de gráficos: ej. $2,5M / $350k
   * @param {number} value
   * @returns {string}
   */
  function formatCompactCurrency(value) {
    const clean = sanitizeZero(value);
    const abs = Math.abs(clean);
    const sign = clean < 0 ? '-' : '';
    if (abs >= 1_000_000) {
      const m = abs / 1_000_000;
      const dec = m % 1 === 0 ? 0 : 2;
      return `${sign}$${getArFormatter(dec).format(m)}M`;
    }
    if (abs >= 1_000) {
      const k = abs / 1_000;
      const dec = k % 1 === 0 ? 0 : 0;
      return `${sign}$${getArFormatter(dec).format(k)}k`;
    }
    return formatCurrency(clean, 0);
  }

  /**
   * Formatea un porcentaje en formato argentino: ej. 4,00%
   * @param {number} pctValue Valor ya expresado en porcentaje (ej. 4 para 4%)
   * @param {number} [decimals=2]
   * @returns {string}
   */
  function formatPercent(pctValue, decimals = 2) {
    const clean = sanitizeZero(pctValue);
    return `${getArFormatter(decimals).format(clean)}%`;
  }

  /**
   * Normaliza y valida los parámetros de entrada.
   * @param {{ capital: number, tasaMensualPct: number, plazo: number }} params
   */
  function normalizeParams(params) {
    const rawCapital = Number(params.capital);
    const rawTasa = Number(params.tasaMensualPct);
    const rawPlazo = Number(params.plazo);

    const capital = Number.isFinite(rawCapital) && rawCapital > 0
      ? rawCapital
      : DEFAULT_PARAMS.capital;
    const tasaMensualPct = Number.isFinite(rawTasa) && rawTasa >= 0
      ? rawTasa
      : DEFAULT_PARAMS.tasaMensualPct;
    const plazo = Number.isFinite(rawPlazo) && rawPlazo >= 1
      ? Math.round(rawPlazo)
      : DEFAULT_PARAMS.plazo;

    return {
      capital,
      tasaMensualPct,
      tasaDecimal: tasaMensualPct / 100,
      plazo,
      tnaPct: tasaMensualPct * 12,
      teaPct: (Math.pow(1 + tasaMensualPct / 100, 12) - 1) * 100,
    };
  }

  /**
   * MÓDULO A: Régimen de Interés Simple
   * I_mes = C0 * i
   * I = C0 * i * n
   * M = C0 * (1 + i * n)
   *
   * @param {number} C0 Capital inicial
   * @param {number} i  Tasa efectiva mensual (decimal, ej. 0.04)
   * @param {number} n  Plazo en meses
   */
  function calcularInteresSimple(C0, i, n) {
    const interesMensual = sanitizeZero(C0 * i);
    const interesTotal = sanitizeZero(C0 * i * n);
    const montoFinal = sanitizeZero(C0 * (1 + i * n));
    const evolucion = [];

    for (let k = 0; k <= n; k++) {
      const interesAcumulado = sanitizeZero(C0 * i * k);
      const monto = sanitizeZero(C0 * (1 + i * k));
      evolucion.push({
        periodo: k,
        capitalInicial: C0,
        interesPeriodo: k === 0 ? 0 : interesMensual,
        interesAcumulado,
        monto,
      });
    }

    return {
      interesMensual,
      interesTotal,
      montoFinal,
      evolucion,
    };
  }

  /**
   * MÓDULO B: Régimen de Interés Compuesto
   * M_k = C0 * (1 + i)^k
   * I_k = M_k - C0
   *
   * @param {number} C0 Capital inicial
   * @param {number} i  Tasa efectiva mensual (decimal, ej. 0.04)
   * @param {number} n  Plazo en meses
   */
  function calcularInteresCompuesto(C0, i, n) {
    const evolucion = [];
    let montoAnterior = C0;

    for (let k = 0; k <= n; k++) {
      const monto = sanitizeZero(C0 * Math.pow(1 + i, k));
      const interesAcumulado = sanitizeZero(monto - C0);
      const interesPeriodo = k === 0 ? 0 : sanitizeZero(monto - montoAnterior);
      const montoSimple = sanitizeZero(C0 * (1 + i * k));
      const diferenciaVsSimple = sanitizeZero(monto - montoSimple);

      evolucion.push({
        periodo: k,
        interesPeriodo,
        interesAcumulado,
        monto,
        montoSimple,
        diferenciaVsSimple,
      });

      montoAnterior = monto;
    }

    const ultimo = evolucion[evolucion.length - 1];

    return {
      interesTotal: ultimo.interesAcumulado,
      montoFinal: ultimo.monto,
      diferenciaVsSimple: ultimo.diferenciaVsSimple,
      evolucion,
    };
  }

  /**
   * MÓDULO C.1: Sistema de Amortización Francés (Cuota Constante)
   * C = C0 * [i * (1 + i)^n] / [(1 + i)^n - 1]
   * Caso borde i = 0 => C = C0 / n
   *
   * @param {number} C0 Capital inicial
   * @param {number} i  Tasa efectiva mensual (decimal)
   * @param {number} n  Plazo en meses
   */
  function calcularSistemaFrances(C0, i, n) {
    let cuotaFija;
    if (i === 0) {
      cuotaFija = C0 / n;
    } else {
      const factor = Math.pow(1 + i, n);
      cuotaFija = C0 * ((i * factor) / (factor - 1));
    }

    const tabla = [];
    let saldo = C0;
    let totalCuotas = 0;
    let totalIntereses = 0;
    let totalAmortizado = 0;

    for (let k = 1; k <= n; k++) {
      const saldoInicial = sanitizeZero(saldo);
      const interes = sanitizeZero(saldoInicial * i);
      const esUltimo = k === n;
      const amortizacion = esUltimo ? saldoInicial : sanitizeZero(cuotaFija - interes);
      const cuota = esUltimo ? sanitizeZero(amortizacion + interes) : sanitizeZero(cuotaFija);
      const saldoFinal = esUltimo ? 0 : sanitizeZero(saldoInicial - amortizacion);

      tabla.push({
        periodo: k,
        saldoInicial,
        cuota,
        interes,
        amortizacion,
        saldoFinal,
      });

      totalCuotas += cuota;
      totalIntereses += interes;
      totalAmortizado += amortizacion;
      saldo = saldoFinal;
    }

    return {
      cuotaFija: sanitizeZero(cuotaFija),
      tabla,
      totales: {
        totalCuotas: sanitizeZero(totalCuotas),
        totalIntereses: sanitizeZero(totalIntereses),
        totalAmortizado: sanitizeZero(totalAmortizado),
      },
    };
  }

  /**
   * MÓDULO C.2: Sistema de Amortización Alemán (Amortización Real Constante)
   * t = C0 / n
   * I_k = Saldo_Inicial_k * i
   * C_k = t + I_k
   *
   * @param {number} C0 Capital inicial
   * @param {number} i  Tasa efectiva mensual (decimal)
   * @param {number} n  Plazo en meses
   */
  function calcularSistemaAleman(C0, i, n) {
    const amortizacionFija = C0 / n;
    const tabla = [];
    let saldo = C0;
    let totalCuotas = 0;
    let totalIntereses = 0;
    let totalAmortizado = 0;

    for (let k = 1; k <= n; k++) {
      const saldoInicial = sanitizeZero(saldo);
      const interes = sanitizeZero(saldoInicial * i);
      const esUltimo = k === n;
      const amortizacion = esUltimo ? saldoInicial : sanitizeZero(amortizacionFija);
      const cuota = sanitizeZero(amortizacion + interes);
      const saldoFinal = esUltimo ? 0 : sanitizeZero(saldoInicial - amortizacion);

      tabla.push({
        periodo: k,
        saldoInicial,
        cuota,
        interes,
        amortizacion,
        saldoFinal,
      });

      totalCuotas += cuota;
      totalIntereses += interes;
      totalAmortizado += amortizacion;
      saldo = saldoFinal;
    }

    return {
      amortizacionFija: sanitizeZero(amortizacionFija),
      cuotaInicial: tabla[0].cuota,
      cuotaFinal: tabla[tabla.length - 1].cuota,
      tabla,
      totales: {
        totalCuotas: sanitizeZero(totalCuotas),
        totalIntereses: sanitizeZero(totalIntereses),
        totalAmortizado: sanitizeZero(totalAmortizado),
      },
    };
  }

  /**
   * MÓDULO D: Simulación Completa y Resumen Comparativo de los 4 Escenarios
   * Recalcula todos los modelos a partir de (capital, tasaMensualPct, plazo).
   *
   * @param {{ capital: number, tasaMensualPct: number, plazo: number }} rawParams
   */
  function simularEscenarios(rawParams) {
    const params = normalizeParams(rawParams);
    const { capital: C0, tasaDecimal: i, plazo: n } = params;

    const simple = calcularInteresSimple(C0, i, n);
    const compuesto = calcularInteresCompuesto(C0, i, n);
    const frances = calcularSistemaFrances(C0, i, n);
    const aleman = calcularSistemaAleman(C0, i, n);

    const ahorroAlemanVsFrances = sanitizeZero(
      frances.totales.totalIntereses - aleman.totales.totalIntereses
    );
    const ahorroAlemanVsFrancesPct =
      frances.totales.totalIntereses > 0
        ? (ahorroAlemanVsFrances / frances.totales.totalIntereses) * 100
        : 0;

    const brechaCompuestoVsSimple = compuesto.diferenciaVsSimple;
    const brechaCompuestoVsSimplePct =
      simple.interesTotal > 0
        ? (brechaCompuestoVsSimple / simple.interesTotal) * 100
        : 0;

    const ahorroAlemanVsSimple = sanitizeZero(
      simple.montoFinal - aleman.totales.totalCuotas
    );
    const ahorroAlemanVsCompuesto = sanitizeZero(
      compuesto.montoFinal - aleman.totales.totalCuotas
    );

    const diferenciaPrimeraCuota = sanitizeZero(
      aleman.cuotaInicial - frances.cuotaFija
    );

    // Período en el que la cuota decreciente del Alemán pasa a ser menor que la fija del Francés
    let mesCruceCuotas = null;
    if (i > 0 && n > 1) {
      for (let k = 0; k < n; k++) {
        if (aleman.tabla[k].cuota < frances.cuotaFija - 1e-6) {
          mesCruceCuotas = k + 1;
          break;
        }
      }
    }

    const costoMinimo = Math.min(
      simple.montoFinal,
      compuesto.montoFinal,
      frances.totales.totalCuotas,
      aleman.totales.totalCuotas
    );

    const escenarios = [
      {
        id: 'aleman',
        nombre: 'Sistema Alemán',
        subtitulo: 'Amortización real constante',
        modalidad: 'Cuotas mensuales decrecientes',
        totalIntereses: aleman.totales.totalIntereses,
        montoTotal: aleman.totales.totalCuotas,
        diferenciaVsMejor: sanitizeZero(aleman.totales.totalCuotas - costoMinimo),
        relacionInteresCapitalPct: (aleman.totales.totalIntereses / C0) * 100,
        badge: i > 0 ? 'Menor costo total' : 'Sin interés',
        estado: 'optimo',
      },
      {
        id: 'frances',
        nombre: 'Sistema Francés',
        subtitulo: 'Cuota periódica constante',
        modalidad: 'Cuotas mensuales fijas',
        totalIntereses: frances.totales.totalIntereses,
        montoTotal: frances.totales.totalCuotas,
        diferenciaVsMejor: sanitizeZero(frances.totales.totalCuotas - costoMinimo),
        relacionInteresCapitalPct: (frances.totales.totalIntereses / C0) * 100,
        badge: i > 0 ? 'Flujo previsible' : 'Sin interés',
        estado: 'alternativa',
      },
      {
        id: 'simple',
        nombre: 'Interés Simple',
        subtitulo: 'Financiación directa proveedor',
        modalidad: 'Pago único al vencimiento (sin amortización)',
        totalIntereses: simple.interesTotal,
        montoTotal: simple.montoFinal,
        diferenciaVsMejor: sanitizeZero(simple.montoFinal - costoMinimo),
        relacionInteresCapitalPct: (simple.interesTotal / C0) * 100,
        badge: i > 0 ? 'Descartado (alto costo)' : 'Sin interés',
        estado: 'descartado',
      },
      {
        id: 'compuesto',
        nombre: 'Interés Compuesto',
        subtitulo: 'Línea de crédito comercial',
        modalidad: 'Pago único al vencimiento (capitalización mensual)',
        totalIntereses: compuesto.interesTotal,
        montoTotal: compuesto.montoFinal,
        diferenciaVsMejor: sanitizeZero(compuesto.montoFinal - costoMinimo),
        relacionInteresCapitalPct: (compuesto.interesTotal / C0) * 100,
        badge: i > 0 ? 'Mayor costo financiero' : 'Sin interés',
        estado: 'descartado',
      },
    ];

    return {
      params,
      simple,
      compuesto,
      frances,
      aleman,
      comparativa: {
        escenarios,
        ahorroAlemanVsFrances,
        ahorroAlemanVsFrancesPct,
        brechaCompuestoVsSimple,
        brechaCompuestoVsSimplePct,
        ahorroAlemanVsSimple,
        ahorroAlemanVsCompuesto,
        diferenciaPrimeraCuota,
        mesCruceCuotas,
        tasaCero: i === 0,
      },
    };
  }

  return {
    DEFAULT_PARAMS,
    PARAM_LIMITS,
    sanitizeZero,
    formatCurrency,
    formatCompactCurrency,
    formatPercent,
    normalizeParams,
    calcularInteresSimple,
    calcularInteresCompuesto,
    calcularSistemaFrances,
    calcularSistemaAleman,
    simularEscenarios,
  };
});
