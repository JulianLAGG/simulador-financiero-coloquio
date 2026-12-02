/**
 * exportExcel.js
 * -------------------------------------------------------------------------
 * Exporta la simulación financiera actual a un archivo Excel real (.xlsx)
 * con 4 hojas organizadas, valores numéricos formateados y fórmulas de totales.
 * Funciona 100% offline usando SheetJS (web/vendor/xlsx.full.min.js).
 */
(function (root, factory) {
  const api = factory(root.XLSX, root.FinancialMath);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FinancialExcel = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (XLSX, FM) {
  'use strict';

  const CURRENCY_FMT = '"$"#,##0.00';
  const PERCENT_FMT = '0.00%';
  const INT_FMT = '0';

  function round2(value) {
    if (!Number.isFinite(value) || Math.abs(value) < 1e-7) return 0;
    return Math.round(value * 100) / 100;
  }

  function currencyCell(value) {
    return { t: 'n', v: round2(value), z: CURRENCY_FMT };
  }

  function percentCell(pctValue) {
    return { t: 'n', v: Number.isFinite(pctValue) ? pctValue / 100 : 0, z: PERCENT_FMT };
  }

  function intCell(value) {
    return { t: 'n', v: Math.round(value), z: INT_FMT };
  }

  function sumFormulaCell(colLetter, startRow, endRow, cachedValue) {
    return {
      t: 'n',
      f: `SUM(${colLetter}${startRow}:${colLetter}${endRow})`,
      v: round2(cachedValue),
      z: CURRENCY_FMT,
    };
  }

  /** Construye una hoja de Cuadro de Marcha (Francés o Alemán) */
  function buildMarchaSheet(xlsx, titulo, sistemaData) {
    const aoa = [
      [titulo],
      [],
      [
        'Período (k)',
        'Saldo Inicial',
        'Cuota (C)',
        'Interés (I)',
        'Amortización Real (t)',
        'Saldo Final',
      ],
    ];

    const startRow = 4; // fila 1-based en Excel donde comienzan los datos
    sistemaData.tabla.forEach((row) => {
      aoa.push([
        intCell(row.periodo),
        currencyCell(row.saldoInicial),
        currencyCell(row.cuota),
        currencyCell(row.interes),
        currencyCell(row.amortizacion),
        currencyCell(row.saldoFinal),
      ]);
    });

    const endRow = startRow + sistemaData.tabla.length - 1;
    aoa.push([
      'Totales',
      '',
      sumFormulaCell('C', startRow, endRow, sistemaData.totales.totalCuotas),
      sumFormulaCell('D', startRow, endRow, sistemaData.totales.totalIntereses),
      sumFormulaCell('E', startRow, endRow, sistemaData.totales.totalAmortizado),
      currencyCell(0),
    ]);

    const ws = xlsx.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 14 },
      { wch: 20 },
      { wch: 18 },
      { wch: 18 },
      { wch: 23 },
      { wch: 20 },
    ];
    return ws;
  }

  /** Construye la hoja Comparativa de Regímenes (Simple vs. Compuesto) */
  function buildRegimenesSheet(xlsx, sim) {
    const aoa = [
      ['Módulos A y B · Evolución Mensual: Interés Simple vs. Interés Compuesto'],
      [],
      [
        'Mes (k)',
        'Interés Simple Mes',
        'Interés Simple Acum.',
        'Monto Simple',
        'Interés Comp. Mes',
        'Interés Comp. Acum.',
        'Monto Compuesto',
        'Diferencia (Comp. - Simp.)',
      ],
    ];

    sim.compuesto.evolucion.forEach((rowComp, idx) => {
      const rowSimp = sim.simple.evolucion[idx];
      aoa.push([
        intCell(rowComp.periodo),
        currencyCell(rowSimp.interesPeriodo),
        currencyCell(rowSimp.interesAcumulado),
        currencyCell(rowSimp.monto),
        currencyCell(rowComp.interesPeriodo),
        currencyCell(rowComp.interesAcumulado),
        currencyCell(rowComp.monto),
        currencyCell(rowComp.diferenciaVsSimple),
      ]);
    });

    const ws = xlsx.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 10 },
      { wch: 20 },
      { wch: 22 },
      { wch: 20 },
      { wch: 20 },
      { wch: 22 },
      { wch: 20 },
      { wch: 26 },
    ];
    return ws;
  }

  /** Construye la hoja de Resumen Ejecutivo y Comparativa Global */
  function buildResumenSheet(xlsx, sim) {
    const { params, frances, aleman, comparativa: c } = sim;

    const aoa = [
      ['Simulador Financiero · Coloquio Integrador de Matemática Financiera (IES Santa María)'],
      ['Evaluación de alternativas de financiación para renovación de equipamiento IT'],
      [],
      ['PARÁMETROS DE LA SIMULACIÓN', 'Valor'],
      ['Capital Inicial (C0)', currencyCell(params.capital)],
      ['Tasa Efectiva Mensual (i)', percentCell(params.tasaMensualPct)],
      ['TNA Equivalente (i × 12)', percentCell(params.tnaPct)],
      ['TEA Equivalente ((1+i)^12 - 1)', percentCell(params.teaPct)],
      ['Plazo (meses)', intCell(params.plazo)],
      [],
      ['COMPARATIVA GLOBAL DE ESCENARIOS'],
      [
        'Escenario',
        'Modalidad de Flujo de Caja',
        'Total Intereses',
        'Monto Total a Pagar',
        'Diferencia vs. Óptimo',
        'Evaluación',
      ],
    ];

    c.escenarios.forEach((esc) => {
      aoa.push([
        esc.nombre,
        esc.modalidad,
        currencyCell(esc.totalIntereses),
        currencyCell(esc.montoTotal),
        currencyCell(esc.diferenciaVsMejor),
        esc.badge,
      ]);
    });

    aoa.push(
      [],
      ['INDICADORES CLAVE DE DECISIÓN', 'Valor'],
      ['Cuota Fija Sistema Alemán', currencyCell(frances.cuotaFija)],
      ['Amortización Fija Sistema Francés (t)', currencyCell(aleman.amortizacionFija)],
      ['Primera Cuota Sistema Francés', currencyCell(aleman.cuotaInicial)],
      ['Última Cuota Sistema Francés', currencyCell(aleman.cuotaFinal)],
      ['Ahorro Sistema Francés vs. Alemán', currencyCell(c.ahorroAlemanVsFrances)],
      ['Ahorro % en Intereses (Francés vs. Alemán)', percentCell(c.ahorroAlemanVsFrancesPct)],
      ['Brecha Interés Compuesto vs. Simple', currencyCell(c.brechaCompuestoVsSimple)],
      ['Ahorro Sistema Francés vs. Compuesto', currencyCell(c.ahorroAlemanVsCompuesto)],
      ['Esfuerzo Inicial Extra Cuota 1 (Francés - Alemán)', currencyCell(c.diferenciaPrimeraCuota)],
      [
        'Mes desde el cual Francés tiene cuota menor a Alemán',
        c.mesCruceCuotas ? intCell(c.mesCruceCuotas) : 'N/A',
      ]
    );

    const ws = xlsx.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 46 },
      { wch: 46 },
      { wch: 20 },
      { wch: 22 },
      { wch: 22 },
      { wch: 24 },
    ];
    return ws;
  }

  /** Genera el libro Excel completo a partir de la simulación */
  function buildWorkbook(sim, xlsxLib) {
    const xlsx = xlsxLib || XLSX || (typeof window !== 'undefined' ? window.XLSX : null);
    if (!xlsx) {
      throw new Error('No se cargó la librería XLSX para exportar a Excel.');
    }

    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, buildResumenSheet(xlsx, sim), 'Resumen Comparativo');
    xlsx.utils.book_append_sheet(wb, buildRegimenesSheet(xlsx, sim), 'Simple vs Compuesto');
    xlsx.utils.book_append_sheet(
      wb,
      buildMarchaSheet(xlsx, 'Módulo C.1 · Cuadro de Marcha — Sistema Alemán (Cuota Constante)', sim.frances),
      'Sistema Aleman'
    );
    xlsx.utils.book_append_sheet(
      wb,
      buildMarchaSheet(xlsx, 'Módulo C.2 · Cuadro de Marcha — Sistema Francés (Amortización Constante)', sim.aleman),
      'Sistema Frances'
    );

    return wb;
  }

  /** Genera un nombre de archivo descriptivo y válido para Windows/Linux */
  function buildFilename(sim) {
    const cap = Math.round(sim.params.capital);
    const tasa = String(sim.params.tasaMensualPct).replace('.', '_');
    const plazo = sim.params.plazo;
    return `Simulador_Financiero_C${cap}_i${tasa}pct_${plazo}m.xlsx`;
  }

  /** Descarga el archivo .xlsx en el navegador */
  function exportSimulationToExcel(sim) {
    const xlsx = XLSX || (typeof window !== 'undefined' ? window.XLSX : null);
    const wb = buildWorkbook(sim, xlsx);
    const filename = buildFilename(sim);
    xlsx.writeFile(wb, filename);
    return filename;
  }

  return {
    buildWorkbook,
    buildFilename,
    exportSimulationToExcel,
  };
});
