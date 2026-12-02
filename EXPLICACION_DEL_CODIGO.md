# Cómo Funciona el Simulador por Detrás (Guía de Estudio para el Equipo)

Esta guía explica en criollo y paso a paso **qué hace cada archivo del proyecto y cómo funcionan los cálculos por detrás**, para que cualquiera del grupo pueda entenderlo, explicarlo y responder preguntas sin problemas.

---

## 1. Visión general: ¿Con qué está hecho?

La aplicación es una **página web interactiva (Single Page App)** hecha con tecnologías estándar:

- **HTML (`web/index.html`)**: la estructura de la página (panel de controles, las 3 pestañas, tarjetas de resultados, tablas y contenedores de gráficos).
- **CSS (`web/css/styles.css`)**: el diseño visual (colores claros de alto contraste para proyector, tablas legibles y números alineados con `tabular-nums`).
- **JavaScript puro (`web/js/*.js`)**: toda la lógica matemática, los gráficos, la interactividad y la exportación a Excel.
- **Librerías locales (`web/vendor/`)**:
  - `chart.umd.min.js` (Chart.js): dibuja los 4 gráficos interactivos.
  - `xlsx.full.min.js` (SheetJS): arma y descarga el archivo Excel (`.xlsx`) real.
- **100% Offline y sin instalaciones**: no necesita internet, no usa base de datos, no usa `npm` ni `pip`. Todo corre directamente en el navegador.

> **Dato clave para recordar:** Toda la matemática está separada en un archivo aparte (`web/js/calculations.js`), sin nada de interfaz mezclada. Eso se llama **separación de responsabilidades** y permite probar las fórmulas automáticamente y mostrárselas limpias al docente si pregunta.

---

## 2. Mapa de archivos del proyecto

| Archivo | Para qué sirve |
| :--- | :--- |
| `Simulador_Financiero_Portable.html` | **Versión todo-en-uno** (HTML + CSS + JS + librerías adentro de un solo archivo). Ideal para abrir con doble clic en cualquier Windows/Mac/Linux sin instalar nada. |
| `abrir_windows.bat` | Acceso directo para Windows: si detecta Python 3 real levanta `app.py`; si no hay Python, abre directamente el navegador con el simulador. |
| `abrir_linux.sh` | Lo mismo pero para Linux / macOS. |
| `app.py` | Servidor web local opcional hecho con la librería estándar de Python 3. Sirve la carpeta `web/` y abre el navegador solo. |
| `web/index.html` | Esqueleto HTML con el panel superior fijo (*sticky*) y las 3 pestañas del coloquio. |
| `web/js/calculations.js` | **El cerebro matemático**: todas las fórmulas de Simple, Compuesto, Francés, Alemán y comparativa. |
| `web/js/app.js` | **El controlador de la pantalla**: escucha cuando movés un deslizador o hacés clic en una pestaña, pide los cálculos a `calculations.js` y actualiza los números, tablas y conclusión. |
| `web/js/charts.js` | **Los 4 gráficos**: crea y actualiza en tiempo real los gráficos con Chart.js. |
| `web/js/exportExcel.js` | **Exportador a Excel**: arma el libro `.xlsx` con 4 hojas y fórmulas `=SUM(...)` reales. |
| `tests/test_calculations.js` | **Pruebas automáticas** (en Node.js) que verifican al centavo todos los resultados del Caso Base y los casos borde (`i = 0%`, `n = 1`, etc.). |
| `build_portable.py` | Script utilitario que junta `web/` en el archivo único `Simulador_Financiero_Portable.html`. |

---

## 3. ¿Qué pasa exactamente cuando movés un deslizador o cambiás un número?

Este es el ciclo completo que ocurre en milisegundos cada vez que tocás Capital (C0), Tasa (i) o Plazo (n):

```text
Usuario mueve un slider o escribe un valor en el panel superior
        │
        ▼
[app.js] Listener de evento 'input' actualiza el objeto `state`
        │  (y mantiene sincronizados el cuadro numérico con el deslizador)
        ▼
[app.js] Llama a `updateAll()`
        │
        ▼
[calculations.js] `FinancialMath.simularEscenarios({ capital, tasaMensualPct, plazo })`
        │  ├── 1. Normaliza parámetros y calcula TNA y TEA
        │  ├── 2. Calcula Interés Simple (mes 0 a n)
        │  ├── 3. Calcula Interés Compuesto (mes 0 a n)
        │  ├── 4. Calcula Sistema Francés (cuadro de marcha mes 1 a n)
        │  ├── 5. Calcula Sistema Alemán (cuadro de marcha mes 1 a n)
        │  └── 6. Calcula ahorros, brechas y mes de cruce de cuotas
        ▼
[app.js] Con el resultado `sim` actualiza TODA la interfaz:
        ├── Panel superior: formato de capital, TNA, TEA y plazo en años/meses
        ├── Pestaña 1: KPIs + tablas Simple/Compuesto + Gráfico 1 (charts.js)
        ├── Pestaña 2: KPIs + banner resumen + Cuadros de Marcha + Gráficos 2 y 3
        └── Pestaña 3: KPIs + Tabla Comparativa + Gráfico 4 + Conclusión redactada en vivo
```

**No hay ningún resultado fijo (hardcodeado):** todo se recalcula desde cero a partir de las fórmulas matemáticas.

---

## 4. El corazón matemático: `web/js/calculations.js`

Veamos qué hace cada parte de `calculations.js` para poder explicarlo con seguridad.

### 4.1. Patrón UMD (por qué anda en el navegador y en Node.js)
Al principio del archivo (líneas 14–20) hay un envoltorio que expone las funciones como `window.FinancialMath` en el navegador y como `module.exports` en Node.js. Gracias a eso podemos correr las pruebas automáticas desde consola (`node tests/test_calculations.js`) usando exactamente el mismo código que corre en la web.

### 4.2. Evitar el error del `-0,00` (`sanitizeZero`)
En computación, los decimales en binario (punto flotante IEEE 754) a veces dejan residuos minúsculos como `-0.0000000000000023`. Si se formatea directo, en la tabla aparecería `-$0,00`.
La función `sanitizeZero(value)` convierte a `0` exacto cualquier valor menor a `1e-7` (`0,0000001`), evitando signos negativos fantasma.

### 4.3. Formateo argentino (`formatCurrency`, `formatPercent`)
Usa la API nativa `Intl.NumberFormat('es-AR')` para mostrar siempre puntos de miles y coma decimal: por ejemplo `$2.500.000,00` y `60,10%`.

### 4.4. Normalización y tasas equivalentes (`normalizeParams`)
Convierte el porcentaje que ingresa el usuario (ej. `4`) a decimal (`0.04`) y calcula automáticamente:
- **TNA (Tasa Nominal Anual):** `tasaMensualPct * 12` -> `4% × 12 = 48,00%`
- **TEA (Tasa Efectiva Anual):** `((1 + i)^12 - 1) * 100` -> `((1,04)^12 - 1) × 100 = 60,10%`

### 4.5. Módulo A · `calcularInteresSimple(C0, i, n)`
Implementa las fórmulas clásicas de interés simple (siempre sobre el capital original C0, sin capitalizar intereses):
- Interés mensual fijo: `interesMensual = C0 * i`
- Interés total: `interesTotal = C0 * i * n`
- Monto final: `montoFinal = C0 * (1 + i * n)`

Luego hace un bucle `for (let k = 0; k <= n; k++)` para armar la tabla mes a mes desde el momento inicial (`k = 0`, monto = C0) hasta el vencimiento (`k = n`).

### 4.6. Módulo B · `calcularInteresCompuesto(C0, i, n)`
Implementa capitalización mensual (interés sobre interés):
- En cada mes `k` (de `0` a `n`):
  - `monto = C0 * Math.pow(1 + i, k)` -> fórmula `M_k = C0 × (1 + i)^k`
  - `interesAcumulado = monto - C0`
  - `interesPeriodo = monto - montoAnterior` (lo que se generó solo en ese mes)
  - `diferenciaVsSimple = monto - montoSimple` (la brecha exacta que genera la capitalización en cada mes)

### 4.7. Módulo C.1 · `calcularSistemaFrances(C0, i, n)`
Calcula el préstamo con **cuota constante**:

1. **Cálculo de la cuota fija (C):**
   ```js
   if (i === 0) {
     cuotaFija = C0 / n;
   } else {
     const factor = Math.pow(1 + i, n);
     cuotaFija = C0 * ((i * factor) / (factor - 1));
   }
   ```
   - **¿Por qué existe el `if (i === 0)`?** Porque en la fórmula `C = C0 × [i × (1 + i)^n] / [(1 + i)^n - 1]`, si `i = 0` el denominador `(1 + 0)^n - 1` da `0` y dividir por cero en programación da `NaN` (error). Con el `if` resolvemos el caso borde limpiamente: sin interés, la cuota es simplemente `C0 / n`.

2. **Construcción del Cuadro de Marcha (`for k = 1 .. n`):**
   - `interes = saldoInicial * i` (se calcula siempre sobre el **saldo adeudado**, no sobre el capital inicial).
   - `amortizacion = cuotaFija - interes` (lo que sobra de la cuota va a bajar la deuda).
   - `saldoFinal = saldoInicial - amortizacion`.
   - **Ajuste de cierre en el último período (`k === n`):** en el último mes se fija `amortizacion = saldoInicial`, `cuota = amortizacion + interes` y `saldoFinal = 0`. Así absorbemos cualquier centésima residual de punto flotante y garantizamos que el saldo final sea exactamente `$0,00` y que la suma de amortizaciones iguale exactamente a C0.

### 4.8. Módulo C.2 · `calcularSistemaAleman(C0, i, n)`
Calcula el préstamo con **amortización real constante**:

1. **Amortización fija mensual:** `amortizacionFija = C0 / n`.
2. **Construcción del Cuadro de Marcha (`for k = 1 .. n`):**
   - `interes = saldoInicial * i` (baja todos los meses en la misma proporción porque el saldo baja de forma constante).
   - `cuota = amortizacion + interes` (por eso las cuotas son decrecientes).
   - `saldoFinal = saldoInicial - amortizacion` (en el último mes se cierra exactamente en `0`).

### 4.9. Módulo D · `simularEscenarios(rawParams)`
Llama a las 4 funciones anteriores y calcula todos los indicadores de decisión:
- `ahorroAlemanVsFrances` y su porcentaje respecto al interés del Francés.
- `brechaCompuestoVsSimple` y su porcentaje respecto al interés Simple.
- `ahorroAlemanVsSimple` y `ahorroAlemanVsCompuesto`.
- `diferenciaPrimeraCuota`: cuánto más alta es la Cuota 1 del Alemán respecto a la cuota fija del Francés.
- **`mesCruceCuotas`**: recorre el cuadro del Alemán desde el mes 1 hasta el mes `n` buscando el **primer mes** donde `aleman.tabla[k].cuota < frances.cuotaFija`. En el caso base da **mes 7**.
- Arma el arreglo `escenarios` ordenado desde la alternativa más económica (Alemán) hasta la más cara (Compuesto), calculando cuánto sobrecosto tiene cada una respecto a la mejor opción (`diferenciaVsMejor`).

---

## 5. La interfaz y la conclusión dinámica: `web/js/app.js`

`app.js` conecta todo lo que ve el usuario con `calculations.js`:

- **Estado (`state`)**: un único objeto en memoria que guarda `capital`, `tasaMensualPct`, `plazo`, qué pestaña está abierta (`regimenes`, `amortizacion`, `comparativa`) y qué vista eligió el usuario en cada tabla o gráfico.
- **Sincronización input ↔ slider (`syncControlsFromState`)**: si escribís un número a mano en la caja, el deslizador se mueve solo; si arrastrás el deslizador, la caja numérica cambia sola. Además admite escribir números mayores al tope del slider (por ejemplo 120 meses o 100% de tasa) sin romperse.
- **Conclusión dinámica (`renderRecommendation`)**: arma el texto técnico de la Pestaña 3 insertando en vivo los montos exactos del escenario actual. Si la tasa es `0%`, cambia el dictamen automáticamente para explicar que las 4 opciones cuestan exactamente lo mismo ($0 de interés).
- **Cambio de pestañas**: muestra el panel seleccionado y llama a `requestAnimationFrame(() => charts.resizeAll())` para que los gráficos que estaban ocultos se ajusten bien al ancho de la pantalla.

---

## 6. Los 4 gráficos interactivos: `web/js/charts.js`

La clase `FinancialCharts` administra 4 instancias de Chart.js:

1. **Gráfico 1 (`renderSimpleVsCompuesto`)**: líneas comparando la recta del Interés Simple vs. la curva exponencial del Compuesto. El tooltip calcula automáticamente la **brecha de capitalización** en el mes donde apoyás el mouse.
2. **Gráfico 2 (`renderCuotas`)**: líneas comparando la recta horizontal de la cuota fija del Francés vs. la recta descendente de la cuota del Alemán. En el tooltip muestra cuánto paga de más o cuánto ahorra el Alemán en ese mes puntual.
3. **Gráfico 3 (`renderComposicion`)**: barras apiladas (*stacked bars*) que muestran cuánto de cada cuota es **Amortización de Capital (verde)** y cuánto es **Interés (terracota)**. Con los botones de arriba cambiás al instante entre Francés y Alemán.
4. **Gráfico 4 (`renderComparativaGlobal`)**: barras verticales comparando los 4 escenarios, con selector para alternar entre **Intereses Totales** y **Monto Total a Pagar**.

> **Detalle técnico piola:** cuando movés un deslizador, los gráficos **no se borran y vuelven a crear**; el código detecta que la instancia ya existe, le reemplaza los datos y llama a `chart.update('none')`. Por eso se actualiza instantáneamente sin parpadeos.

---

## 7. Exportación a Excel: `web/js/exportExcel.js`

Cuando hacés clic en **"Descargar Excel"**:
- Toma el último objeto `sim` calculado (`state.lastSimulation`).
- Con la librería local **SheetJS** crea un libro `.xlsx` con **4 hojas**:
  1. `Resumen Comparativo`: parámetros (C0, i, TNA, TEA, n), tabla comparativa de los 4 escenarios e indicadores clave.
  2. `Simple vs Compuesto`: evolución mes a mes de ambos regímenes y su brecha.
  3. `Sistema Frances`: cuadro de marcha completo + fila de totales con **fórmulas reales de Excel** (`=SUM(C4:C15)`, `=SUM(D4:D15)`, `=SUM(E4:E15)`).
  4. `Sistema Aleman`: cuadro de marcha completo + fila de totales con fórmulas `=SUM(...)`.
- Las celdas se guardan como **números reales con formato de moneda/porcentaje**, no como texto, por lo que si el profe abre el Excel puede sumar, verificar y auditar las fórmulas.
- El nombre del archivo se genera automáticamente con los parámetros activos, por ejemplo: `Simulador_Financiero_C2500000_i4pct_12m.xlsx`.

---

## 8. Lanzadores multiplataforma y pruebas

- **`Simulador_Financiero_Portable.html`**: generado por `build_portable.py`, pega adentro de un único HTML todo el CSS, Chart.js, SheetJS y los 4 archivos JS. Por eso se puede pasar por WhatsApp o Drive como un solo archivo y abre en cualquier PC o celular.
- **`app.py`**: levanta un servidor HTTP local en `127.0.0.1:8542` (si está ocupado busca automáticamente otro puerto libre) y abre el navegador. Agrega cabecera `Cache-Control: no-store` para que siempre cargue los últimos cambios.
- **`abrir_windows.bat`**: revisa si Windows tiene Python 3 real instalado (esquivando el falso acceso directo de la Microsoft Store). Si tiene Python, corre `app.py`; si no tiene Python, abre directamente el simulador en el navegador.
- **`tests/test_calculations.js`**: verifica automáticamente con `assert`:
  1. Todos los resultados del Caso Base al centavo.
  2. El caso borde `i = 0%`.
  3. El caso borde `n = 1` mes y un escenario de estrés (`$5.000.000`, `6%`, `24 meses`), comprobando el orden lógico `Compuesto > Simple > Francés > Alemán` y saldo final exacto `0` sin `-0`.

---

## 9. Chuleta rápida (si alguien pregunta algo técnico)

- **¿Por qué hicieron la app en web (HTML/JS) y no solo en consola?**
  Porque permite mostrar en el proyector las tablas, los 4 gráficos interactivos, hacer pruebas de sensibilidad en vivo con deslizadores y abrirla en cualquier computadora del aula sin instalar librerías.
- **¿Los números están escritos a mano o se calculan solos?**
  Todos se calculan en tiempo real desde las fórmulas en `web/js/calculations.js`. Si cambiás cualquier parámetro arriba, se recalculan KPIs, cuadros de marcha, gráficos, conclusión y el Excel descargable.
- **¿Cómo aseguran que el saldo final dé exactamente `$0,00`?**
  En el último período (`k === n`), la amortización se iguala exactamente al saldo inicial restante y el saldo final se fija en `0`, además de filtrar residuos menores a `10^-7` con `sanitizeZero` para evitar `-0,00`.
- **¿Qué pasa si ponen tasa `0%`?**
  El Sistema Francés detecta `i === 0` para evitar una división por cero en la fórmula y calcula `cuota = C0 / n`. Todas las alternativas terminan costando exactamente el capital inicial con `$0,00` de interés.
