# Simulador Financiero · Coloquio Integrador de Matemática Financiera

Aplicación web interactiva (**Single Page App**) desarrollada como soporte informático de cálculo y exposición para el coloquio grupal de **Matemática Financiera** (*Tecnicatura Superior en Desarrollo de Software – IES Santa María*).

Simula el rol de una consultora financiera que evalúa cuatro alternativas de financiación para una empresa local de desarrollo de software que necesita renovar equipamiento (servidores y estaciones de trabajo).

---

## Cómo abrir y ejecutar la aplicación

La aplicación funciona **100% offline** (Chart.js y SheetJS están incluidos localmente en `web/vendor/`) y **no requiere instalar dependencias ni paquetes externos** (`pip` o `npm`).

### Opción 1 · Un solo archivo portable (Más fácil — Windows, Linux, macOS y móvil)

Hacé **doble clic** directamente sobre:

```text
Simulador_Financiero_Portable.html
```

Es un único archivo autocontenido con todo el CSS, JavaScript y librerías embebidas. Abre al instante en Chrome, Edge o Firefox sin Python, sin servidor y sin carteles de permisos en Windows.

### Opción 2 · Con Python (Windows, Linux y macOS)

Si tenés **Python 3** instalado, el script `app.py` levanta un servidor web local y abre automáticamente tu navegador predeterminado.

- **En Linux / macOS:**
  ```bash
  python3 app.py
  ```
  *(También podés ejecutar `./abrir_linux.sh`.)*

- **En Windows:**
  ```bat
  python app.py
  ```
  *(O simplemente hacé **doble clic** en `abrir_windows.bat`; si no hay Python 3 instalado, abre automáticamente el navegador igual.)*

Por defecto se abre en `http://127.0.0.1:8542/`. Si el puerto `8542` está ocupado (tanto en IPv4 como en IPv6), `app.py` busca automáticamente el siguiente puerto libre (o pide uno al sistema operativo) y lo muestra en consola. Para cerrarlo, presioná `Ctrl + C`.

> **Opciones útiles de `app.py`:**
> - `python3 app.py --port 9000` → elige un puerto específico.
> - `python3 app.py --no-browser` → levanta el servidor sin abrir el navegador automáticamente.

### Opción 3 · Carpeta `web/` directo en el navegador

También podés abrir directamente `web/index.html` con doble clic (o arrastrándolo a Chrome, Firefox o Edge). Todos los cálculos, tablas, gráficos y exportación a Excel funcionan igual de forma local.

---

## Cómo funciona la aplicación

### 1. Panel de Control Sticky (Prueba de Sensibilidad en Vivo)
Permanece siempre visible en la parte superior mientras recorrés tablas y gráficos. Permite modificar:
- **Capital Inicial ($C_0$):** por defecto `$2.500.000`
- **Tasa Efectiva Mensual ($i$):** por defecto `4%` (muestra en vivo la **TNA `48,00%`** y la **TEA `60,10%`**)
- **Plazo ($n$):** por defecto `12 meses`

Cada parámetro cuenta con **input numérico y deslizador sincronizados**. No existe ningún valor calculado hardcodeado: cualquier modificación recalcula en tiempo real todas las KPIs, cuadros de marcha, gráficos y la conclusión financiera.

Además incluye:
- Botón **"Descargar Excel"** para exportar el escenario activo a un libro `.xlsx` real con 4 hojas (`Resumen Comparativo`, `Simple vs Compuesto`, `Sistema Frances` y `Sistema Aleman`), valores numéricos formateados y fórmulas `=SUM(...)` en totales.
- Botón **"Restaurar caso base"** para volver al instante a `$2.500.000 / 4% / 12 meses`.

### 2. Navegación por Pestañas (Guía para la Defensa Oral)

1. **Pestaña 1 · Regímenes de Interés (Módulos A y B)**
   - **Interés Simple** (financiación directa de proveedor): interés mensual constante, interés total, monto final y evolución mes a mes desde `k = 0` hasta `n`.
   - **Interés Compuesto** (línea de crédito comercial): capitalización mensual, interés acumulado y brecha frente al interés simple.
   - **Gráfico 1:** Evolución mensual del Monto comparando la recta lineal (Simple) vs. la curva exponencial (Compuesto).
   - **Tablas:** Vista comparativa mes a mes (Simple vs. Compuesto + columna de diferencia) y vista dedicada de Interés Simple.

2. **Pestaña 2 · Amortización (Módulo C)**
   - **Sistema Francés** (cuota constante, incluyendo manejo del caso borde `i = 0%`).
   - **Sistema Alemán** (amortización real constante `t = C0 / n`, cuotas decrecientes).
   - **Gráfico 2:** Evolución de la cuota mensual (Francés constante vs. Alemán decreciente) indicando el mes de cruce.
   - **Gráfico 3:** Composición de cada cuota (Amortización Real vs. Interés) con selector en vivo entre Francés y Alemán.
   - **Cuadros de Marcha:** Columnas `Período (k)` | `Saldo Inicial` | `Cuota (C)` | `Interés (I)` | `Amortización Real (t)` | `Saldo Final`, con fila de **Totales** y saldo final exacto `$0,00` (sin `-0,00`).

3. **Pestaña 3 · Comparativa y Conclusión (Módulo D)**
   - **Gráfico 4:** Barras comparando los 4 escenarios por **Intereses Totales** o **Monto Total a Pagar**.
   - **Tabla Resumen Global:** Compara modalidad de flujo de caja, intereses totales, monto total y sobrecosto frente a la mejor alternativa.
   - **Conclusión y Recomendación Dinámica:** Redacta automáticamente los argumentos técnicos con las cifras exactas del escenario activo (por qué descartar Simple y Compuesto, cuándo elegir Alemán por menor costo total o precancelación, y cuándo elegir Francés para cuidar la liquidez inicial).

---

## Estructura del Proyecto

```text
financieraColoquio/
├── Simulador_Financiero_Portable.html  # Versión 100% portable en 1 solo archivo (doble clic en cualquier SO)
├── LEEME_PRIMERO.txt                   # Instrucciones rápidas para compañeros en Windows
├── GUION_EXPOSICION_PROFE.md           # Guion paso a paso para defender las preguntas ante el profesor
├── EXPLICACION_DEL_CODIGO.md           # Guía de estudio explicando todo lo que pasa detrás en el código
├── abrir_windows.bat                   # Acceso directo con doble clic para Windows
├── abrir_linux.sh                      # Acceso directo ejecutable para Linux / macOS
├── app.py                              # Servidor HTTP local multiplataforma (Python 3 estándar)
├── build_portable.py                   # Script que regenera Simulador_Financiero_Portable.html desde web/
├── README.md                           # Esta documentación
├── tests/
│   └── test_calculations.js            # Pruebas automatizadas de precisión matemática (Node.js)
└── web/
    ├── index.html                      # Estructura semántica de la Single Page App
    ├── css/
    │   └── styles.css                  # Interfaz cálida de alto contraste para proyector y tabular-nums
    ├── js/
    │   ├── calculations.js             # Lógica financiera PURA (fácil de mostrar en el coloquio)
    │   ├── charts.js                   # Gráficos interactivos con Chart.js y tooltips es-AR
    │   ├── exportExcel.js              # Exportador a Excel (.xlsx) con 4 hojas y fórmulas =SUM(...)
    │   └── app.js                      # Controlador de estado, eventos, tablas y recomendación
    └── vendor/
        ├── chart.umd.min.js            # Chart.js 4.4.7 local (funcionamiento 100% offline)
        └── xlsx.full.min.js            # SheetJS local para generar archivos Excel .xlsx offline
```

> **Tip para la defensa oral:** Si el docente pregunta por la implementación de las fórmulas, podés abrir directamente `web/js/calculations.js`. Contiene exclusivamente funciones puras (`calcularInteresSimple`, `calcularInteresCompuesto`, `calcularSistemaFrances`, `calcularSistemaAleman` y `simularEscenarios`), separadas por completo del código de interfaz.

---

## Verificación de Precisión Matemática (Caso Base)

Con `C0 = $2.500.000`, `n = 12 meses` e `i = 4%` mensual (`TNA 48%`), la aplicación verifica al centavo:

| Escenario | Indicadores Clave | Interés Total | Total a Pagar |
| :--- | :--- | ---: | ---: |
| **Interés Simple** | Interés mensual fijo: `$100.000,00` | `$1.200.000,00` | `$3.700.000,00` |
| **Interés Compuesto** | Brecha vs. Simple: `$302.580,55` | `$1.502.580,55` | `$4.002.580,55` |
| **Sistema Francés** | Cuota fija: `$266.380,43` | `$696.565,18` | `$3.196.565,18` |
| **Sistema Alemán** | Amortización: `$208.333,33` · Cuota 1: `$308.333,33` · Cuota 12: `$216.666,67` | `$650.000,00` | `$3.150.000,00` |

- **Ahorro Sistema Alemán vs. Francés:** `$46.565,18` (`6,68%` menos en intereses).
- **Mes de cruce de cuotas:** a partir del **mes 7**, la cuota del Sistema Alemán pasa a ser menor que la cuota fija del Francés.

### Ejecutar pruebas automatizadas (opcional, requiere Node.js)

```bash
node tests/test_calculations.js
```
