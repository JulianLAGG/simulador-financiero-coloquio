#!/usr/bin/env python3
"""
build_portable.py
-------------------------------------------------------------------------
Genera un único archivo HTML autocontenido (`Simulador_Financiero_Portable.html`)
con todos los estilos, librerías (Chart.js y SheetJS) y scripts embebidos.

Permite abrir la aplicación con un simple doble clic en Windows, Linux, macOS
o celular, sin necesidad de instalar Python ni levantar un servidor local.
"""

from __future__ import annotations

import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
OUTPUT_FILE = BASE_DIR / "Simulador_Financiero_Portable.html"


def escape_inline_script(js_code: str) -> str:
    """Evita que una secuencia literal </script> dentro del JS rompa el HTML."""
    return re.sub(r"</script", r"<\/script", js_code, flags=re.IGNORECASE)


def build_portable() -> Path:
    html = (WEB_DIR / "index.html").read_text(encoding="utf-8")

    # 1. Inlinear hojas de estilo locales (<link rel="stylesheet" href="..." />)
    def replace_css(match: re.Match[str]) -> str:
        rel_path = match.group(1)
        css_path = WEB_DIR / rel_path
        if not css_path.is_file():
            raise FileNotFoundError(f"No se encontró el CSS referenciado: {css_path}")
        css_content = css_path.read_text(encoding="utf-8")
        return f"<style>\n/* Embebido desde {rel_path} */\n{css_content}\n</style>"

    html = re.sub(
        r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>',
        replace_css,
        html,
    )

    # 2. Inlinear scripts locales (<script src="..."></script>)
    def replace_js(match: re.Match[str]) -> str:
        rel_path = match.group(1)
        js_path = WEB_DIR / rel_path
        if not js_path.is_file():
            raise FileNotFoundError(f"No se encontró el JS referenciado: {js_path}")
        js_content = escape_inline_script(js_path.read_text(encoding="utf-8"))
        return f"<script>\n/* Embebido desde {rel_path} */\n{js_content}\n</script>"

    html = re.sub(
        r'<script\s+src="([^"]+)"></script>',
        replace_js,
        html,
    )

    banner = (
        "<!--\n"
        "  Simulador Financiero · Versión Portable Autocontenida (1 solo archivo)\n"
        "  Funciona 100% offline en Windows, Linux, macOS y navegadores móviles.\n"
        "  Generado automáticamente por build_portable.py desde la carpeta web/.\n"
        "-->\n"
    )
    OUTPUT_FILE.write_text(banner + html, encoding="utf-8")
    return OUTPUT_FILE


if __name__ == "__main__":
    out = build_portable()
    size_kb = out.stat().st_size / 1024
    print(f"Archivo portable generado: {out.name} ({size_kb:.1f} KB)")
