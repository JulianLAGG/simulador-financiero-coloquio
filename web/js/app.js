/**
 * app.js
 * -------------------------------------------------------------------------
 * Controlador principal de la interfaz del Simulador Financiero.
 * Conecta el panel de control sticky, las pestañas, tablas, gráficos,
 * conclusión dinámica y modal de fórmulas con la lógica pura de calculations.js.
 */
(function () {
  'use strict';

  const FM = window.FinancialMath;
  const charts = new window.FinancialCharts();

  /** Estado reactivo de la aplicación */
  const state = {
    capital: FM.DEFAULT_PARAMS.capital,
    tasaMensualPct: FM.DEFAULT_PARAMS.tasaMensualPct,
    plazo: FM.DEFAULT_PARAMS.plazo,
    activeTab: 'regimenes',
    regimenTableView: 'comparativa', // 'comparativa' | 'simple'
    composicionSystem: 'frances',    // 'frances' | 'aleman'
    marchaView: 'frances',           // 'frances' | 'aleman' | 'ambos'
    globalMetric: 'intereses',       // 'intereses' | 'monto'
    lastSimulation: null,
  };

  /** Referencias DOM */
  const dom = {
    inputCapital: document.getElementById('inputCapital'),
    sliderCapital: document.getElementById('sliderCapital'),
    displayCapital: document.getElementById('displayCapital'),

    inputTasa: document.getElementById('inputTasa'),
    sliderTasa: document.getElementById('sliderTasa'),
    displayTasaEquiv: document.getElementById('displayTasaEquiv'),

    inputPlazo: document.getElementById('inputPlazo'),
    sliderPlazo: document.getElementById('sliderPlazo'),
    displayPlazoEquiv: document.getElementById('displayPlazoEquiv'),

    btnResetBase: document.getElementById('btnResetBase'),
    btnExportExcel: document.getElementById('btnExportExcel'),

    // KPIs Regímenes
    kpiSimpleMonto: document.getElementById('kpiSimpleMonto'),
    kpiSimpleInteres: document.getElementById('kpiSimpleInteres'),
    kpiSimpleMensual: document.getElementById('kpiSimpleMensual'),
    kpiCompuestoMonto: document.getElementById('kpiCompuestoMonto'),
    kpiCompuestoInteres: document.getElementById('kpiCompuestoInteres'),
    kpiCompuestoUltimoMes: document.getElementById('kpiCompuestoUltimoMes'),
    kpiBrechaSimpleComp: document.getElementById('kpiBrechaSimpleComp'),
    kpiBrechaPct: document.getElementById('kpiBrechaPct'),

    // Tablas Regímenes
    tituloTablaRegimenes: document.getElementById('tituloTablaRegimenes'),
    wrapTablaRegimenComparativa: document.getElementById('wrapTablaRegimenComparativa'),
    wrapTablaRegimenSimple: document.getElementById('wrapTablaRegimenSimple'),
    tbodyRegimenComparativa: document.getElementById('tbodyRegimenComparativa'),
    tbodyRegimenSimple: document.getElementById('tbodyRegimenSimple'),

    // KPIs Amortización
    kpiFrancesCuota: document.getElementById('kpiFrancesCuota'),
    kpiFrancesInteres: document.getElementById('kpiFrancesInteres'),
    kpiFrancesTotal: document.getElementById('kpiFrancesTotal'),
    kpiFrancesPrimeraAmort: document.getElementById('kpiFrancesPrimeraAmort'),
    kpiAlemanAmort: document.getElementById('kpiAlemanAmort'),
    kpiAlemanRangoCuota: document.getElementById('kpiAlemanRangoCuota'),
    kpiAlemanInteres: document.getElementById('kpiAlemanInteres'),
    kpiAlemanTotal: document.getElementById('kpiAlemanTotal'),
    amortInsightBar: document.getElementById('amortInsightBar'),

    // Cuadros de Marcha
    wrapMarchaFrances: document.getElementById('wrapMarchaFrances'),
    wrapMarchaAleman: document.getElementById('wrapMarchaAleman'),
    tbodyFrances: document.getElementById('tbodyFrances'),
    tfootFrances: document.getElementById('tfootFrances'),
    tbodyAleman: document.getElementById('tbodyAleman'),
    tfootAleman: document.getElementById('tfootAleman'),

    // Comparativa Global
    kpiAhorroAlemanFrances: document.getElementById('kpiAhorroAlemanFrances'),
    kpiAhorroAlemanFrancesPct: document.getElementById('kpiAhorroAlemanFrancesPct'),
    kpiCompBrechaGlobal: document.getElementById('kpiCompBrechaGlobal'),
    kpiCompBrechaGlobalPct: document.getElementById('kpiCompBrechaGlobalPct'),
    kpiAhorroAlemanCompuesto: document.getElementById('kpiAhorroAlemanCompuesto'),
    kpiDiferenciaCuota1: document.getElementById('kpiDiferenciaCuota1'),
    kpiMesCruce: document.getElementById('kpiMesCruce'),
    tbodyComparativaGlobal: document.getElementById('tbodyComparativaGlobal'),
    recommendationContent: document.getElementById('recommendationContent'),
  };

  /** Formatea equivalencia de plazo en meses/años */
  function formatPlazoEquiv(meses) {
    if (meses === 1) return '1 mes';
    if (meses % 12 === 0) {
      const anios = meses / 12;
      return `${meses} meses (${anios} ${anios === 1 ? 'año' : 'años'})`;
    }
    if (meses > 12) {
      const anios = Math.floor(meses / 12);
      const resto = meses % 12;
      return `${meses} meses (${anios}a ${resto}m)`;
    }
    return `${meses} meses`;
  }

  /** Sincroniza inputs numéricos y sliders con el estado actual */
  function syncControlsFromState(skipInputId) {
    if (skipInputId !== 'inputCapital') dom.inputCapital.value = state.capital;
    dom.sliderCapital.value = Math.min(
      Math.max(state.capital, Number(dom.sliderCapital.min)),
      Number(dom.sliderCapital.max)
    );

    if (skipInputId !== 'inputTasa') dom.inputTasa.value = state.tasaMensualPct;
    dom.sliderTasa.value = Math.min(
      Math.max(state.tasaMensualPct, Number(dom.sliderTasa.min)),
      Number(dom.sliderTasa.max)
    );

    if (skipInputId !== 'inputPlazo') dom.inputPlazo.value = state.plazo;
    dom.sliderPlazo.value = Math.min(
      Math.max(state.plazo, Number(dom.sliderPlazo.min)),
      Number(dom.sliderPlazo.max)
    );
  }

  /** Renderiza toda la aplicación a partir de la simulación en tiempo real */
  function updateAll() {
    const sim = FM.simularEscenarios({
      capital: state.capital,
      tasaMensualPct: state.tasaMensualPct,
      plazo: state.plazo,
    });
    state.lastSimulation = sim;

    renderControlMeta(sim);
    renderRegimenes(sim);
    renderAmortizacion(sim);
    renderComparativa(sim);
  }

  /** Actualiza etiquetas vivas del panel de control */
  function renderControlMeta(sim) {
    dom.displayCapital.textContent = FM.formatCurrency(sim.params.capital);
    dom.displayTasaEquiv.textContent = `TNA ${FM.formatPercent(sim.params.tnaPct)} · TEA ${FM.formatPercent(sim.params.teaPct)}`;
    dom.displayPlazoEquiv.textContent = formatPlazoEquiv(sim.params.plazo);
  }

  /** Renderiza Pestaña 1: Regímenes de Interés (Simple y Compuesto) */
  function renderRegimenes(sim) {
    dom.kpiSimpleMonto.textContent = FM.formatCurrency(sim.simple.montoFinal);
    dom.kpiSimpleInteres.textContent = FM.formatCurrency(sim.simple.interesTotal);
    dom.kpiSimpleMensual.textContent = FM.formatCurrency(sim.simple.interesMensual);

    const ultimoComp = sim.compuesto.evolucion[sim.compuesto.evolucion.length - 1];
    dom.kpiCompuestoMonto.textContent = FM.formatCurrency(sim.compuesto.montoFinal);
    dom.kpiCompuestoInteres.textContent = FM.formatCurrency(sim.compuesto.interesTotal);
    dom.kpiCompuestoUltimoMes.textContent = FM.formatCurrency(ultimoComp.interesPeriodo);

    dom.kpiBrechaSimpleComp.textContent = FM.formatCurrency(sim.compuesto.diferenciaVsSimple);
    dom.kpiBrechaPct.textContent = sim.comparativa.tasaCero
      ? '0,00%'
      : `+${FM.formatPercent(sim.comparativa.brechaCompuestoVsSimplePct)}`;

    // Tabla Comparativa (Módulo B)
    const rowsComp = sim.compuesto.evolucion.map((rowComp, idx) => {
      const rowSimp = sim.simple.evolucion[idx];
      return `
        <tr>
          <td class="mono">Mes ${rowComp.periodo}</td>
          <td class="num">${FM.formatCurrency(rowSimp.interesAcumulado)}</td>
          <td class="num cell-highlight-amber">${FM.formatCurrency(rowSimp.monto)}</td>
          <td class="num">${FM.formatCurrency(rowComp.interesAcumulado)}</td>
          <td class="num cell-highlight-rose">${FM.formatCurrency(rowComp.monto)}</td>
          <td class="num cell-highlight-sky">${FM.formatCurrency(rowComp.diferenciaVsSimple)}</td>
        </tr>
      `;
    });
    dom.tbodyRegimenComparativa.innerHTML = rowsComp.join('');

    // Tabla Interés Simple (Módulo A)
    const rowsSimple = sim.simple.evolucion.map((row) => `
      <tr>
        <td class="mono">Mes ${row.periodo}</td>
        <td class="num">${FM.formatCurrency(row.capitalInicial)}</td>
        <td class="num">${FM.formatCurrency(row.interesPeriodo)}</td>
        <td class="num cell-highlight-amber">${FM.formatCurrency(row.interesAcumulado)}</td>
        <td class="num">${FM.formatCurrency(row.monto)}</td>
      </tr>
    `);
    dom.tbodyRegimenSimple.innerHTML = rowsSimple.join('');

    charts.renderSimpleVsCompuesto(sim);
  }

  /** Renderiza un Cuadro de Marcha (Francés o Alemán) */
  function renderMarchaTable(tbody, tfoot, data) {
    tbody.innerHTML = data.tabla
      .map(
        (row) => `
        <tr>
          <td class="mono">${row.periodo}</td>
          <td class="num">${FM.formatCurrency(row.saldoInicial)}</td>
          <td class="num cell-highlight-sky">${FM.formatCurrency(row.cuota)}</td>
          <td class="num cell-highlight-rose">${FM.formatCurrency(row.interes)}</td>
          <td class="num cell-highlight-emerald">${FM.formatCurrency(row.amortizacion)}</td>
          <td class="num">${FM.formatCurrency(row.saldoFinal)}</td>
        </tr>
      `
      )
      .join('');

    tfoot.innerHTML = `
      <tr>
        <td>Totales</td>
        <td class="num">—</td>
        <td class="num">${FM.formatCurrency(data.totales.totalCuotas)}</td>
        <td class="num cell-highlight-rose">${FM.formatCurrency(data.totales.totalIntereses)}</td>
        <td class="num cell-highlight-emerald">${FM.formatCurrency(data.totales.totalAmortizado)}</td>
        <td class="num">${FM.formatCurrency(0)}</td>
      </tr>
    `;
  }

  /** Renderiza Pestaña 2: Sistemas de Amortización */
  function renderAmortizacion(sim) {
    dom.kpiFrancesCuota.textContent = FM.formatCurrency(sim.frances.cuotaFija);
    dom.kpiFrancesInteres.textContent = FM.formatCurrency(sim.frances.totales.totalIntereses);
    dom.kpiFrancesTotal.textContent = FM.formatCurrency(sim.frances.totales.totalCuotas);
    dom.kpiFrancesPrimeraAmort.textContent = FM.formatCurrency(sim.frances.tabla[0].amortizacion);

    dom.kpiAlemanAmort.textContent = FM.formatCurrency(sim.aleman.amortizacionFija);
    dom.kpiAlemanRangoCuota.textContent = `${FM.formatCurrency(sim.aleman.cuotaInicial)} → ${FM.formatCurrency(sim.aleman.cuotaFinal)}`;
    dom.kpiAlemanInteres.textContent = FM.formatCurrency(sim.aleman.totales.totalIntereses);
    dom.kpiAlemanTotal.textContent = FM.formatCurrency(sim.aleman.totales.totalCuotas);

    const comp = sim.comparativa;
    if (comp.tasaCero) {
      dom.amortInsightBar.innerHTML = `
        <span>Con <strong>tasa 0%</strong>, tanto el Sistema Alemán como el Sistema Francés producen cuotas idénticas de
        <strong class="mono">${FM.formatCurrency(sim.frances.cuotaFija)}</strong> sin costo financiero.</span>
      `;
    } else if (sim.params.plazo === 1) {
      dom.amortInsightBar.innerHTML = `
        <span>En un plazo de <strong>1 solo mes</strong>, ambos sistemas coinciden en una única cuota de
        <strong class="mono">${FM.formatCurrency(sim.frances.cuotaFija)}</strong>.</span>
      `;
    } else {
      dom.amortInsightBar.innerHTML = `
        <span>El <strong>Sistema Francés</strong> ahorra <strong class="mono">${FM.formatCurrency(comp.ahorroAlemanVsFrances)}</strong>
        en intereses frente al Alemán (<span class="mono">${FM.formatPercent(comp.ahorroAlemanVsFrancesPct)}</span> menos).
        Su primera cuota exige <strong class="mono">+${FM.formatCurrency(comp.diferenciaPrimeraCuota)}</strong> adicionales, pero a partir del
        <strong>mes ${comp.mesCruceCuotas}</strong> pasa a ser más baja que la cuota fija del Alemán.</span>
      `;
    }

    renderMarchaTable(dom.tbodyFrances, dom.tfootFrances, sim.frances);
    renderMarchaTable(dom.tbodyAleman, dom.tfootAleman, sim.aleman);

    charts.renderCuotas(sim);
    charts.renderComposicion(sim, state.composicionSystem);
  }

  /** Renderiza Pestaña 3: Comparativa Global y Recomendación Dinámica */
  function renderComparativa(sim) {
    const comp = sim.comparativa;

    dom.kpiAhorroAlemanFrances.textContent = FM.formatCurrency(comp.ahorroAlemanVsFrances);
    dom.kpiAhorroAlemanFrancesPct.textContent = comp.tasaCero
      ? 'Sin intereses (0%)'
      : `${FM.formatPercent(comp.ahorroAlemanVsFrancesPct)} menos en intereses`;

    dom.kpiCompBrechaGlobal.textContent = FM.formatCurrency(comp.brechaCompuestoVsSimple);
    dom.kpiCompBrechaGlobalPct.textContent = comp.tasaCero
      ? 'Sin brecha de capitalización'
      : `+${FM.formatPercent(comp.brechaCompuestoVsSimplePct)} sobre interés simple`;

    dom.kpiAhorroAlemanCompuesto.textContent = FM.formatCurrency(comp.ahorroAlemanVsCompuesto);

    const diffC1 = comp.diferenciaPrimeraCuota;
    dom.kpiDiferenciaCuota1.textContent = diffC1 > 0 ? `+${FM.formatCurrency(diffC1)}` : FM.formatCurrency(diffC1);
    dom.kpiMesCruce.textContent = comp.mesCruceCuotas
      ? `Francés menor desde mes ${comp.mesCruceCuotas}`
      : 'Cuotas equivalentes';

    dom.tbodyComparativaGlobal.innerHTML = comp.escenarios
      .map((esc) => {
        const pillClass =
          esc.estado === 'optimo'
            ? 'eval-optimo'
            : esc.estado === 'alternativa'
            ? 'eval-alternativa'
            : 'eval-descartado';
        const diffText =
          esc.diferenciaVsMejor === 0
            ? 'Referencia óptima'
            : `+${FM.formatCurrency(esc.diferenciaVsMejor)}`;
        const diffClass = esc.diferenciaVsMejor === 0 ? 'cell-highlight-emerald' : 'cell-highlight-rose';

        return `
          <tr>
            <td>
              <strong>${esc.nombre}</strong>
              <div style="font-size:12px; color: var(--text-muted);">${esc.subtitulo}</div>
            </td>
            <td>${esc.modalidad}</td>
            <td class="num">${FM.formatCurrency(esc.totalIntereses)}</td>
            <td class="num"><strong>${FM.formatCurrency(esc.montoTotal)}</strong></td>
            <td class="num ${diffClass}">${diffText}</td>
            <td><span class="eval-pill ${pillClass}">${esc.badge}</span></td>
          </tr>
        `;
      })
      .join('');

    renderRecommendation(sim);
    charts.renderComparativaGlobal(sim, state.globalMetric);
  }

  /** Genera la recomendación técnico-financiera 100% dinámica */
  function renderRecommendation(sim) {
    const { params, simple, compuesto, frances, aleman, comparativa: c } = sim;

    if (c.tasaCero) {
      dom.recommendationContent.innerHTML = `
        <p class="rec-lead">
          Con una tasa mensual del <strong class="mono">0,00%</strong> sobre un capital de
          <strong class="mono">${FM.formatCurrency(params.capital)}</strong> a <strong class="mono">${params.plazo}</strong> meses,
          ninguna alternativa genera intereses (<strong class="mono">$0,00</strong>). El costo total es idéntico en los cuatro escenarios
          (<strong class="mono">${FM.formatCurrency(params.capital)}</strong>), por lo que la decisión depende únicamente de la conveniencia
          del flujo de caja: diferir el pago al vencimiento o repartirlo en cuotas mensuales de
          <strong class="mono">${FM.formatCurrency(frances.cuotaFija)}</strong>.
        </p>
      `;
      return;
    }

    const cruceTexto = c.mesCruceCuotas
      ? `A partir del <strong>mes ${c.mesCruceCuotas}</strong>, la cuota del Sistema Francés desciende por debajo de la cuota fija del Alemán.`
      : `Para un plazo de 1 mes, ambos sistemas resultan equivalentes.`;

    dom.recommendationContent.innerHTML = `
      <p class="rec-lead">
        Para financiar <strong class="mono">${FM.formatCurrency(params.capital)}</strong> en equipamiento IT a una tasa efectiva mensual del
        <strong class="mono">${FM.formatPercent(params.tasaMensualPct)}</strong> (<span class="mono">TNA ${FM.formatPercent(params.tnaPct)}</span>)
        durante <strong class="mono">${params.plazo} meses</strong>, la diferencia entre la opción más cara y la más eficiente alcanza
        <strong class="mono" style="color:var(--emerald)">${FM.formatCurrency(c.ahorroAlemanVsCompuesto)}</strong>.
        El <strong>Sistema Francés</strong> permite ahorrar <strong class="mono" style="color:var(--emerald)">${FM.formatCurrency(c.ahorroAlemanVsFrances)}</strong>
        frente al Sistema Alemán, mientras que el <strong>Interés Compuesto</strong> resulta
        <strong class="mono" style="color:var(--rose)">${FM.formatCurrency(c.brechaCompuestoVsSimple)}</strong> más costoso que el Interés Simple por el efecto exponencial de la capitalización.
      </p>

      <div class="rec-cards-grid">
        <div class="rec-item rec-descarte">
          <h4>1. Descartar Simple y Compuesto</h4>
          <p>
            No amortizan capital durante el plazo: los intereses se calculan siempre sobre la totalidad del capital (o sobre intereses acumulados).
            Exigen pagar <strong class="mono">${FM.formatCurrency(simple.montoFinal)}</strong> (Simple) o
            <strong class="mono">${FM.formatCurrency(compuesto.montoFinal)}</strong> (Compuesto) en un único desembolso al mes ${params.plazo},
            generando un sobrecosto de <strong class="mono">${FM.formatCurrency(c.ahorroAlemanVsSimple)}</strong> a
            <strong class="mono">${FM.formatCurrency(c.ahorroAlemanVsCompuesto)}</strong> respecto al Sistema Francés.
          </p>
        </div>

        <div class="rec-item rec-optimo">
          <h4>2. Sistema Francés · Óptimo Financiero</h4>
          <p>
            Ofrece el <strong>menor costo financiero total</strong> (<strong class="mono">${FM.formatCurrency(aleman.totales.totalIntereses)}</strong> en intereses;
            total <strong class="mono">${FM.formatCurrency(aleman.totales.totalCuotas)}</strong>) al amortizar
            <strong class="mono">${FM.formatCurrency(aleman.amortizacionFija)}</strong> fijos de capital por mes.
            Recomendado si la empresa cuenta con liquidez inicial para afrontar la primera cuota de
            <strong class="mono">${FM.formatCurrency(aleman.cuotaInicial)}</strong> o prevé <strong>precancelar</strong> el préstamo. ${cruceTexto}
          </p>
        </div>

        <div class="rec-item rec-alternativa">
          <h4>3. Sistema Alemán · Cuidado de Caja</h4>
          <p>
            Brinda <strong>previsibilidad presupuestaria</strong> con cuota fija de
            <strong class="mono">${FM.formatCurrency(frances.cuotaFija)}</strong> y reduce el desembolso del primer mes en
            <strong class="mono">${FM.formatCurrency(c.diferenciaPrimeraCuota)}</strong> frente al Francés, a cambio de
            <strong class="mono">${FM.formatCurrency(c.ahorroAlemanVsFrances)}</strong> adicionales en intereses totales.
            Ideal si se prioriza proteger la liquidez mensual inicial mientras el nuevo hardware entra en producción.
          </p>
        </div>
      </div>
    `;
  }

  /** Configura todos los listeners interactivos */
  function bindEvents() {
    // Capital
    dom.inputCapital.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (Number.isFinite(val) && val > 0) {
        state.capital = val;
        syncControlsFromState('inputCapital');
        updateAll();
      }
    });
    dom.sliderCapital.addEventListener('input', (e) => {
      state.capital = Number(e.target.value);
      syncControlsFromState();
      updateAll();
    });

    // Tasa mensual
    dom.inputTasa.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (Number.isFinite(val) && val >= 0 && val <= 100) {
        state.tasaMensualPct = val;
        syncControlsFromState('inputTasa');
        updateAll();
      }
    });
    dom.sliderTasa.addEventListener('input', (e) => {
      state.tasaMensualPct = Number(e.target.value);
      syncControlsFromState();
      updateAll();
    });

    // Plazo
    dom.inputPlazo.addEventListener('input', (e) => {
      const val = Math.round(Number(e.target.value));
      if (Number.isFinite(val) && val >= 1 && val <= 240) {
        state.plazo = val;
        syncControlsFromState('inputPlazo');
        updateAll();
      }
    });
    dom.sliderPlazo.addEventListener('input', (e) => {
      state.plazo = Math.round(Number(e.target.value));
      syncControlsFromState();
      updateAll();
    });

    // Botón Descargar Excel (.xlsx)
    if (dom.btnExportExcel) {
      dom.btnExportExcel.addEventListener('click', () => {
        if (!state.lastSimulation || !window.FinancialExcel) return;
        window.FinancialExcel.exportSimulationToExcel(state.lastSimulation);
      });
    }

    // Botón Restaurar Caso Base
    dom.btnResetBase.addEventListener('click', () => {
      state.capital = FM.DEFAULT_PARAMS.capital;
      state.tasaMensualPct = FM.DEFAULT_PARAMS.tasaMensualPct;
      state.plazo = FM.DEFAULT_PARAMS.plazo;
      syncControlsFromState();
      updateAll();
    });

    // Pestañas principales
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        state.activeTab = target;

        document.querySelectorAll('.tab-btn').forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });

        document.querySelectorAll('.tab-panel').forEach((panel) => {
          panel.classList.toggle('is-active', panel.id === `tab-${target}`);
        });

        // En móvil, si el usuario estaba muy abajo, devuelve la vista al inicio de la pestaña
        if (window.innerWidth <= 720) {
          const tabsBar = document.querySelector('.tabs-bar');
          if (tabsBar) {
            const top = tabsBar.getBoundingClientRect().top + window.scrollY;
            if (window.scrollY > top + 40) {
              window.scrollTo({ top, behavior: 'smooth' });
            }
          }
        }

        // Asegura que los canvas recién visibles ajusten su tamaño correctamente
        requestAnimationFrame(() => charts.resizeAll());
      });
    });

    // Toggle tabla Regímenes (Comparativa vs Solo Simple)
    document.querySelectorAll('[data-regimen-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.regimenView;
        state.regimenTableView = view;
        document.querySelectorAll('[data-regimen-view]').forEach((b) =>
          b.classList.toggle('is-active', b.dataset.regimenView === view)
        );
        dom.wrapTablaRegimenComparativa.classList.toggle('is-hidden', view !== 'comparativa');
        dom.wrapTablaRegimenSimple.classList.toggle('is-hidden', view !== 'simple');
        dom.tituloTablaRegimenes.textContent =
          view === 'simple'
            ? 'Módulo A · Evolución Mes a Mes bajo Interés Simple'
            : 'Evolución Mes a Mes: Interés Simple vs. Compuesto';
      });
    });

    // Toggle gráfico de Composición (Francés vs Alemán)
    document.querySelectorAll('[data-comp-system]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sys = btn.dataset.compSystem;
        state.composicionSystem = sys;
        document.querySelectorAll('[data-comp-system]').forEach((b) =>
          b.classList.toggle('is-active', b.dataset.compSystem === sys)
        );
        if (state.lastSimulation) {
          charts.renderComposicion(state.lastSimulation, sys);
        }
      });
    });

    // Toggle Cuadros de Marcha (Francés | Alemán | Ambos)
    document.querySelectorAll('[data-marcha-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.marchaView;
        state.marchaView = view;
        document.querySelectorAll('[data-marcha-view]').forEach((b) =>
          b.classList.toggle('is-active', b.dataset.marchaView === view)
        );
        dom.wrapMarchaFrances.classList.toggle('is-hidden', view === 'aleman');
        dom.wrapMarchaAleman.classList.toggle('is-hidden', view === 'frances');
      });
    });

    // Toggle métrica Gráfico Global (Intereses vs Monto Total)
    document.querySelectorAll('[data-global-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const metric = btn.dataset.globalMetric;
        state.globalMetric = metric;
        document.querySelectorAll('[data-global-metric]').forEach((b) =>
          b.classList.toggle('is-active', b.dataset.globalMetric === metric)
        );
        if (state.lastSimulation) {
          charts.renderComparativaGlobal(state.lastSimulation, metric);
        }
      });
    });
    // Ajustar gráficos al cambiar orientación o tamaño de pantalla (móvil <-> escritorio)
    let lastIsMobile = window.innerWidth <= 640;
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const nowMobile = window.innerWidth <= 640;
        if (nowMobile !== lastIsMobile && state.lastSimulation) {
          lastIsMobile = nowMobile;
          charts.resetForViewport();
          charts.renderSimpleVsCompuesto(state.lastSimulation);
          charts.renderCuotas(state.lastSimulation);
          charts.renderComposicion(state.lastSimulation, state.composicionSystem);
          charts.renderComparativaGlobal(state.lastSimulation, state.globalMetric);
        }
        charts.resizeAll();
      }, 180);
    });
  }

  // Inicialización
  syncControlsFromState();
  bindEvents();
  updateAll();
})();
