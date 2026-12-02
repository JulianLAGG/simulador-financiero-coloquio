/**
 * charts.js
 * -------------------------------------------------------------------------
 * Capa de visualización con Chart.js.
 * Administra la creación y actualización reactiva en tiempo real de los
 * gráficos obligatorios del coloquio, con tooltips en formato argentino.
 */
(function (root) {
  'use strict';

  const { formatCurrency, formatCompactCurrency } = root.FinancialMath;

  const COLORS = {
    // Gráfico 1: Interés Simple vs. Compuesto (Azul eléctrico vs. Rojo carmesí)
    simple: '#2563eb',
    simpleBg: 'rgba(37, 99, 235, 0.14)',
    compuesto: '#dc2626',
    compuestoBg: 'rgba(220, 38, 38, 0.16)',

    // Gráfico 2: Cuotas Mensuales (Púrpura intenso vs. Naranja vibrante)
    cuotaFija: '#7c3aed',
    cuotaFijaBg: 'rgba(124, 58, 237, 0.14)',
    cuotaDecreciente: '#ea580c',
    cuotaDecrecienteBg: 'rgba(234, 88, 12, 0.14)',

    // Gráfico 3: Composición de la Cuota (Azul cian vivo vs. Naranja intenso)
    amortizacion: 'rgba(2, 132, 199, 0.92)',
    amortizacionBorder: '#0369a1',
    interes: 'rgba(249, 115, 22, 0.92)',
    interesBorder: '#c2410c',

    // Gráfico 4: Comparativa Global (4 colores primarios de máximo contraste)
    barOptimo: 'rgba(22, 163, 74, 0.90)',
    barOptimoBorder: '#15803d',
    barCuotaFija: 'rgba(245, 158, 11, 0.92)',
    barCuotaFijaBorder: '#b45309',
    barSimple: 'rgba(37, 99, 235, 0.90)',
    barSimpleBorder: '#1d4ed8',
    barCompuesto: 'rgba(220, 38, 38, 0.90)',
    barCompuestoBorder: '#b91c1c',

    grid: 'rgba(110, 95, 78, 0.16)',
    text: '#2d251e',
    muted: '#6e6052',
    tooltipBg: 'rgba(45, 37, 30, 0.95)',
    tooltipBorder: 'rgba(181, 99, 69, 0.35)',
  };

  function isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth <= 640;
  }

  function baseScales(xTitle, options = {}) {
    const mobile = isMobileViewport();
    return {
      x: {
        grid: { color: 'transparent' },
        ticks: {
          color: COLORS.muted,
          autoSkip: options.autoSkip !== undefined ? options.autoSkip : true,
          maxTicksLimit: options.maxTicksLimit !== undefined ? options.maxTicksLimit : (mobile ? 6 : undefined),
          maxRotation: 0,
          font: { family: "'JetBrains Mono', monospace", size: mobile ? 10 : 11 },
        },
        title: xTitle
          ? { display: true, text: xTitle, color: COLORS.muted, font: { size: mobile ? 10.5 : 12 } }
          : undefined,
      },
      y: {
        beginAtZero: false,
        grid: { color: COLORS.grid },
        ticks: {
          color: COLORS.muted,
          maxTicksLimit: mobile ? 5 : undefined,
          font: { family: "'JetBrains Mono', monospace", size: mobile ? 10 : 11 },
          callback: (value) => formatCompactCurrency(value),
        },
      },
    };
  }

  function baseTooltip(extraFooter) {
    const mobile = isMobileViewport();
    return {
      backgroundColor: COLORS.tooltipBg,
      borderColor: COLORS.tooltipBorder,
      borderWidth: 1,
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: mobile ? 9 : 12,
      cornerRadius: 10,
      titleFont: { size: mobile ? 12 : 13, weight: '600' },
      bodyFont: { family: "'JetBrains Mono', monospace", size: mobile ? 11 : 12 },
      callbacks: {
        label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
        footer: extraFooter,
      },
    };
  }

  class FinancialCharts {
    constructor() {
      this.instances = {
        simpleVsCompuesto: null,
        cuotas: null,
        composicion: null,
        comparativaGlobal: null,
      };
    }

    /**
     * Gráfico 1: Evolución mensual de Monto — Interés Simple vs. Compuesto
     */
    renderSimpleVsCompuesto(sim) {
      const ctx = document.getElementById('chartSimpleVsCompuesto');
      if (!ctx) return;

      const mobile = isMobileViewport();
      const labels = sim.simple.evolucion.map((row) => (mobile ? `M${row.periodo}` : `Mes ${row.periodo}`));
      const dataSimple = sim.simple.evolucion.map((row) => row.monto);
      const dataCompuesto = sim.compuesto.evolucion.map((row) => row.monto);

      const chart = this.instances.simpleVsCompuesto;
      if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = dataSimple;
        chart.data.datasets[1].data = dataCompuesto;
        chart.update('none');
        return;
      }

      this.instances.simpleVsCompuesto = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Interés Simple (lineal)',
              data: dataSimple,
              borderColor: COLORS.simple,
              backgroundColor: COLORS.simpleBg,
              pointBackgroundColor: COLORS.simple,
              pointBorderColor: '#ffffff',
              pointBorderWidth: 1.5,
              pointStyle: 'circle',
              borderWidth: 3.5,
              pointRadius: 4.5,
              pointHoverRadius: 7,
              tension: 0,
              fill: false,
            },
            {
              label: 'Interés Compuesto (exponencial)',
              data: dataCompuesto,
              borderColor: COLORS.compuesto,
              backgroundColor: COLORS.compuestoBg,
              pointBackgroundColor: COLORS.compuesto,
              pointBorderColor: '#ffffff',
              pointBorderWidth: 1.5,
              pointStyle: 'rectRot',
              borderWidth: 3.5,
              pointRadius: 5,
              pointHoverRadius: 7.5,
              tension: 0.22,
              fill: '-1',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip((items) => {
              if (items.length >= 2) {
                const diff = items[1].parsed.y - items[0].parsed.y;
                return `Brecha de capitalización: ${formatCurrency(diff)}`;
              }
              return '';
            }),
          },
          scales: baseScales('Período (meses)'),
        },
      });
    }

    /**
     * Gráfico 2: Evolución de la Cuota Mensual — Francés vs. Alemán
     */
    renderCuotas(sim) {
      const ctx = document.getElementById('chartCuotas');
      if (!ctx) return;

      const labels = sim.frances.tabla.map((row) => `M${row.periodo}`);
      const dataFrances = sim.frances.tabla.map((row) => row.cuota);
      const dataAleman = sim.aleman.tabla.map((row) => row.cuota);

      const chart = this.instances.cuotas;
      if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = dataFrances;
        chart.data.datasets[1].data = dataAleman;
        chart.update('none');
        return;
      }

      this.instances.cuotas = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Sistema Alemán (cuota fija)',
              data: dataFrances,
              borderColor: COLORS.cuotaFija,
              backgroundColor: COLORS.cuotaFijaBg,
              pointBackgroundColor: COLORS.cuotaFija,
              pointBorderColor: '#ffffff',
              pointBorderWidth: 1.5,
              pointStyle: 'circle',
              borderWidth: 3.5,
              pointRadius: 4.5,
              pointHoverRadius: 7,
              tension: 0,
            },
            {
              label: 'Sistema Francés (cuota decreciente)',
              data: dataAleman,
              borderColor: COLORS.cuotaDecreciente,
              backgroundColor: COLORS.cuotaDecrecienteBg,
              pointBackgroundColor: COLORS.cuotaDecreciente,
              pointBorderColor: '#ffffff',
              pointBorderWidth: 1.5,
              pointStyle: 'triangle',
              borderWidth: 3.5,
              pointRadius: 5.5,
              pointHoverRadius: 7.5,
              tension: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: COLORS.text, usePointStyle: true, boxWidth: 10, padding: 14, font: { weight: '600' } },
            },
            tooltip: baseTooltip((items) => {
              if (items.length >= 2) {
                const diff = items[1].parsed.y - items[0].parsed.y;
                const label = diff >= 0 ? 'Francés paga +' : 'Francés ahorra ';
                return `${label}${formatCurrency(Math.abs(diff))} en esta cuota`;
              }
              return '';
            }),
          },
          scales: baseScales('Período'),
        },
      });
    }

    /**
     * Gráfico 3: Composición de la Cuota (Amortización Real vs. Interés)
     */
    renderComposicion(sim, sistema) {
      const ctx = document.getElementById('chartComposicion');
      if (!ctx) return;

      const tabla = sistema === 'aleman' ? sim.aleman.tabla : sim.frances.tabla;
      const labels = tabla.map((row) => `M${row.periodo}`);
      const dataAmort = tabla.map((row) => row.amortizacion);
      const dataInteres = tabla.map((row) => row.interes);

      const chart = this.instances.composicion;
      if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = dataAmort;
        chart.data.datasets[1].data = dataInteres;
        chart.update('none');
        return;
      }

      const scales = baseScales('Período');
      scales.x.stacked = true;
      scales.y.stacked = true;
      scales.y.beginAtZero = true;

      this.instances.composicion = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Amortización Real (Capital)',
              data: dataAmort,
              backgroundColor: COLORS.amortizacion,
              borderColor: COLORS.amortizacionBorder,
              borderWidth: 1.5,
              borderRadius: 5,
            },
            {
              label: 'Interés del Período',
              data: dataInteres,
              backgroundColor: COLORS.interes,
              borderColor: COLORS.interesBorder,
              borderWidth: 1.5,
              borderRadius: 5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: COLORS.text, usePointStyle: true, boxWidth: 10, padding: 14, font: { weight: '600' } },
            },
            tooltip: baseTooltip((items) => {
              const total = items.reduce((acc, it) => acc + it.parsed.y, 0);
              return `Cuota total: ${formatCurrency(total)}`;
            }),
          },
          scales,
        },
      });
    }

    /**
     * Gráfico 4: Comparativa Global de los 4 Escenarios (Intereses o Monto Total)
     */
    renderComparativaGlobal(sim, metric) {
      const ctx = document.getElementById('chartComparativaGlobal');
      if (!ctx) return;

      const mobile = isMobileViewport();
      const items = [
        { label: mobile ? ['Sistema', 'Francés'] : 'Sistema Francés', color: COLORS.barOptimo, border: COLORS.barOptimoBorder, intereses: sim.aleman.totales.totalIntereses, monto: sim.aleman.totales.totalCuotas },
        { label: mobile ? ['Sistema', 'Alemán'] : 'Sistema Alemán', color: COLORS.barCuotaFija, border: COLORS.barCuotaFijaBorder, intereses: sim.frances.totales.totalIntereses, monto: sim.frances.totales.totalCuotas },
        { label: mobile ? ['Interés', 'Simple'] : 'Interés Simple', color: COLORS.barSimple, border: COLORS.barSimpleBorder, intereses: sim.simple.interesTotal, monto: sim.simple.montoFinal },
        { label: mobile ? ['Interés', 'Compuesto'] : 'Interés Compuesto', color: COLORS.barCompuesto, border: COLORS.barCompuestoBorder, intereses: sim.compuesto.interesTotal, monto: sim.compuesto.montoFinal },
      ];

      const labels = items.map((x) => x.label);
      const values = items.map((x) => (metric === 'monto' ? x.monto : x.intereses));
      const datasetLabel = metric === 'monto' ? 'Monto Total a Pagar' : 'Intereses Totales';

      const chart = this.instances.comparativaGlobal;
      if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].label = datasetLabel;
        chart.data.datasets[0].data = values;
        chart.update('none');
        return;
      }

      const scales = baseScales(null, { autoSkip: false, maxTicksLimit: 4 });
      scales.y.beginAtZero = true;

      this.instances.comparativaGlobal = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: datasetLabel,
              data: values,
              backgroundColor: items.map((x) => x.color),
              borderColor: items.map((x) => x.border),
              borderWidth: 2,
              borderRadius: 10,
              maxBarThickness: mobile ? 48 : 72,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(),
          },
          scales,
        },
      });
    }

    /**
     * Destruye las instancias actuales para recrearlas con opciones acordes al viewport.
     */
    resetForViewport() {
      Object.keys(this.instances).forEach((key) => {
        if (this.instances[key]) {
          this.instances[key].destroy();
          this.instances[key] = null;
        }
      });
    }

    /**
     * Fuerza el redimensionamiento cuando cambia la pestaña visible.
     */
    resizeAll() {
      Object.values(this.instances).forEach((instance) => {
        if (instance) {
          instance.resize();
        }
      });
    }
  }

  root.FinancialCharts = FinancialCharts;
})(typeof globalThis !== 'undefined' ? globalThis : window);
