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
    amber: '#b67a24',
    amberBg: 'rgba(182, 122, 36, 0.14)',
    rose: '#b54f43',
    roseBg: 'rgba(181, 79, 67, 0.14)',
    sky: '#496d85',
    skyBg: 'rgba(73, 109, 133, 0.14)',
    emerald: '#5a734f',
    emeraldBg: 'rgba(90, 115, 79, 0.16)',
    grid: 'rgba(110, 95, 78, 0.14)',
    text: '#4c4136',
    muted: '#7a6d5f',
    tooltipBg: 'rgba(45, 37, 30, 0.95)',
    tooltipBorder: 'rgba(181, 99, 69, 0.35)',
  };

  function baseScales(xTitle) {
    return {
      x: {
        grid: { color: 'transparent' },
        ticks: { color: COLORS.muted, font: { family: "'JetBrains Mono', monospace", size: 11 } },
        title: xTitle
          ? { display: true, text: xTitle, color: COLORS.muted, font: { size: 12 } }
          : undefined,
      },
      y: {
        beginAtZero: false,
        grid: { color: COLORS.grid },
        ticks: {
          color: COLORS.muted,
          font: { family: "'JetBrains Mono', monospace", size: 11 },
          callback: (value) => formatCompactCurrency(value),
        },
      },
    };
  }

  function baseTooltip(extraFooter) {
    return {
      backgroundColor: COLORS.tooltipBg,
      borderColor: COLORS.tooltipBorder,
      borderWidth: 1,
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 10,
      titleFont: { size: 13, weight: '600' },
      bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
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

      const labels = sim.simple.evolucion.map((row) => `Mes ${row.periodo}`);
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
              borderColor: COLORS.amber,
              backgroundColor: COLORS.amberBg,
              borderWidth: 2.8,
              pointRadius: 3.5,
              pointHoverRadius: 6,
              tension: 0,
              fill: false,
            },
            {
              label: 'Interés Compuesto (exponencial)',
              data: dataCompuesto,
              borderColor: COLORS.rose,
              backgroundColor: COLORS.roseBg,
              borderWidth: 2.8,
              pointRadius: 3.5,
              pointHoverRadius: 6,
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
              label: 'Sistema Francés (cuota fija)',
              data: dataFrances,
              borderColor: COLORS.sky,
              backgroundColor: COLORS.skyBg,
              borderWidth: 2.8,
              pointRadius: 3,
              pointHoverRadius: 6,
              tension: 0,
            },
            {
              label: 'Sistema Alemán (cuota decreciente)',
              data: dataAleman,
              borderColor: COLORS.emerald,
              backgroundColor: COLORS.emeraldBg,
              borderWidth: 2.8,
              pointRadius: 3,
              pointHoverRadius: 6,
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
              labels: { color: COLORS.text, usePointStyle: true, boxWidth: 8, padding: 14 },
            },
            tooltip: baseTooltip((items) => {
              if (items.length >= 2) {
                const diff = items[1].parsed.y - items[0].parsed.y;
                const label = diff >= 0 ? 'Alemán paga +' : 'Alemán ahorra ';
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
              backgroundColor: 'rgba(90, 115, 79, 0.85)',
              borderRadius: 5,
            },
            {
              label: 'Interés del Período',
              data: dataInteres,
              backgroundColor: 'rgba(181, 99, 69, 0.84)',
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
              labels: { color: COLORS.text, usePointStyle: true, boxWidth: 8, padding: 14 },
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

      const items = [
        { label: 'Sistema Alemán', color: 'rgba(90, 115, 79, 0.86)', border: COLORS.emerald, intereses: sim.aleman.totales.totalIntereses, monto: sim.aleman.totales.totalCuotas },
        { label: 'Sistema Francés', color: 'rgba(73, 109, 133, 0.86)', border: COLORS.sky, intereses: sim.frances.totales.totalIntereses, monto: sim.frances.totales.totalCuotas },
        { label: 'Interés Simple', color: 'rgba(182, 122, 36, 0.84)', border: COLORS.amber, intereses: sim.simple.interesTotal, monto: sim.simple.montoFinal },
        { label: 'Interés Compuesto', color: 'rgba(181, 79, 67, 0.86)', border: COLORS.rose, intereses: sim.compuesto.interesTotal, monto: sim.compuesto.montoFinal },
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

      const scales = baseScales(null);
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
              borderWidth: 1.5,
              borderRadius: 10,
              maxBarThickness: 72,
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
