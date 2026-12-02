/**
 * tests/test_calculations.js
 * Verificación automatizada de precisión matemática (Sección 4 del Coloquio)
 * y casos borde (i = 0%, n = 1, saldos finales exactos, sin -0.00).
 */
'use strict';

const assert = require('assert');
const FM = require('../web/js/calculations.js');

function assertCurrency(actual, expectedFormatted, label) {
  const formatted = FM.formatCurrency(actual);
  assert.strictEqual(
    formatted,
    expectedFormatted,
    `${label}: esperado "${expectedFormatted}", obtenido "${formatted}" (raw=${actual})`
  );
}

console.log('=== 1. Verificación Caso Base (C0 = $2.500.000, n = 12, i = 4%) ===');
const base = FM.simularEscenarios(FM.DEFAULT_PARAMS);

// Interés Simple
assertCurrency(base.simple.interesTotal, '$1.200.000,00', 'Simple · Interés Total');
assertCurrency(base.simple.montoFinal, '$3.700.000,00', 'Simple · Monto Final');
assertCurrency(base.simple.interesMensual, '$100.000,00', 'Simple · Interés Mensual');
assert.strictEqual(base.simple.evolucion.length, 13, 'Simple · Evolución de mes 0 a 12');

// Interés Compuesto
assertCurrency(base.compuesto.interesTotal, '$1.502.580,55', 'Compuesto · Interés Total');
assertCurrency(base.compuesto.montoFinal, '$4.002.580,55', 'Compuesto · Monto Final');
assertCurrency(base.compuesto.diferenciaVsSimple, '$302.580,55', 'Compuesto · Brecha vs Simple');
assert.strictEqual(base.compuesto.evolucion.length, 13, 'Compuesto · Evolución de mes 0 a 12');

// Sistema Francés
assertCurrency(base.frances.cuotaFija, '$266.380,43', 'Francés · Cuota');
assertCurrency(base.frances.totales.totalIntereses, '$696.565,18', 'Francés · Interés Total');
assertCurrency(base.frances.totales.totalCuotas, '$3.196.565,18', 'Francés · Total Pagado');
assertCurrency(base.frances.totales.totalAmortizado, '$2.500.000,00', 'Francés · Total Amortizado');
assert.strictEqual(base.frances.tabla[11].saldoFinal, 0, 'Francés · Saldo Final exacto 0');
assert.ok(!Object.is(base.frances.tabla[11].saldoFinal, -0), 'Francés · Sin -0');
assertCurrency(base.frances.tabla[11].saldoFinal, '$0,00', 'Francés · Saldo Final formateado');

// Sistema Alemán
assertCurrency(base.aleman.amortizacionFija, '$208.333,33', 'Alemán · Amortización');
assertCurrency(base.aleman.cuotaInicial, '$308.333,33', 'Alemán · Cuota 1');
assertCurrency(base.aleman.cuotaFinal, '$216.666,67', 'Alemán · Cuota 12');
assertCurrency(base.aleman.totales.totalIntereses, '$650.000,00', 'Alemán · Interés Total');
assertCurrency(base.aleman.totales.totalCuotas, '$3.150.000,00', 'Alemán · Total Pagado');
assertCurrency(base.aleman.totales.totalAmortizado, '$2.500.000,00', 'Alemán · Total Amortizado');
assert.strictEqual(base.aleman.tabla[11].saldoFinal, 0, 'Alemán · Saldo Final exacto 0');
assert.ok(!Object.is(base.aleman.tabla[11].saldoFinal, -0), 'Alemán · Sin -0');

// Ahorro Alemán vs Francés
assertCurrency(base.comparativa.ahorroAlemanVsFrances, '$46.565,18', 'Ahorro Alemán vs Francés');
assert.strictEqual(base.comparativa.mesCruceCuotas, 7, 'Mes de cruce de cuotas (mes 7)');

console.log('✓ Todos los valores del Caso Base coinciden al centavo.');

console.log('=== 2. Verificación Caso Borde (i = 0%) ===');
const zeroRate = FM.simularEscenarios({ capital: 2500000, tasaMensualPct: 0, plazo: 12 });
assertCurrency(zeroRate.simple.interesTotal, '$0,00', 'i=0 · Simple Interés');
assertCurrency(zeroRate.compuesto.interesTotal, '$0,00', 'i=0 · Compuesto Interés');
assertCurrency(zeroRate.frances.cuotaFija, '$208.333,33', 'i=0 · Francés Cuota');
assertCurrency(zeroRate.frances.totales.totalCuotas, '$2.500.000,00', 'i=0 · Francés Total');
assertCurrency(zeroRate.aleman.totales.totalCuotas, '$2.500.000,00', 'i=0 · Alemán Total');
assertCurrency(zeroRate.comparativa.ahorroAlemanVsFrances, '$0,00', 'i=0 · Ahorro');
assert.strictEqual(zeroRate.comparativa.tasaCero, true, 'i=0 · Flag tasaCero');
console.log('✓ Caso borde i = 0% verificado.');

console.log('=== 3. Verificación Sensibilidad (n = 1 y n = 24, i = 6%) ===');
const oneMonth = FM.simularEscenarios({ capital: 1000000, tasaMensualPct: 5, plazo: 1 });
assertCurrency(oneMonth.frances.cuotaFija, '$1.050.000,00', 'n=1 · Francés Cuota');
assertCurrency(oneMonth.aleman.cuotaInicial, '$1.050.000,00', 'n=1 · Alemán Cuota');
assertCurrency(oneMonth.comparativa.ahorroAlemanVsFrances, '$0,00', 'n=1 · Ahorro');

const stress = FM.simularEscenarios({ capital: 5000000, tasaMensualPct: 6, plazo: 24 });
assert.ok(stress.compuesto.montoFinal > stress.simple.montoFinal, 'Stress · Compuesto > Simple');
assert.ok(stress.simple.montoFinal > stress.frances.totales.totalCuotas, 'Stress · Simple > Francés');
assert.ok(stress.frances.totales.totalCuotas > stress.aleman.totales.totalCuotas, 'Stress · Francés > Alemán');
assert.strictEqual(stress.frances.tabla[23].saldoFinal, 0, 'Stress · Francés saldo final 0');
assert.strictEqual(stress.aleman.tabla[23].saldoFinal, 0, 'Stress · Alemán saldo final 0');
console.log('✓ Pruebas de sensibilidad verificadas.');

console.log('\nTODAS LAS PRUEBAS PASARON EXITOSAMENTE.');
