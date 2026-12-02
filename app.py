#!/usr/bin/env python3
"""
app.py — Lanzador multiplataforma (Windows / Linux / macOS)
Simulador Financiero · Coloquio Integrador de Matemática Financiera (IES Santa María)

Sin dependencias externas: utiliza únicamente la biblioteca estándar de Python 3.
Levanta un servidor HTTP local para la carpeta `web/` y abre el navegador web.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
HOST = "127.0.0.1"
DEFAULT_PORT = 8542


class ExclusiveHTTPServer(http.server.ThreadingHTTPServer):
    """Servidor HTTP que evita colisionar con puertos ocupados en Windows y Linux."""

    allow_reuse_address = False


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """Sirve archivos estáticos desde `web/` sin llenar la consola de ruido."""

    def end_headers(self) -> None:
        # Evita caché agresiva al editar durante pruebas del coloquio
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        # Silencia los logs repetitivos de cada archivo estático
        return


def is_port_listening(port: int) -> bool:
    """Comprueba si ya hay algún servicio escuchando en IPv4 o IPv6 para ese puerto."""
    targets = [(socket.AF_INET, "127.0.0.1")]
    if socket.has_ipv6:
        targets.append((socket.AF_INET6, "::1"))

    for family, addr in targets:
        try:
            with socket.socket(family, socket.SOCK_STREAM) as sock:
                sock.settimeout(0.08)
                if sock.connect_ex((addr, port)) == 0:
                    return True
        except OSError:
            continue
    return False


def create_server(
    host: str,
    preferred_port: int,
    handler: type[http.server.BaseHTTPRequestHandler],
    attempts: int = 50,
) -> tuple[ExclusiveHTTPServer, int]:
    """Crea el servidor en el primer puerto realmente libre (o pide uno al SO)."""
    for port in range(preferred_port, preferred_port + attempts):
        if is_port_listening(port):
            continue
        try:
            server = ExclusiveHTTPServer((host, port), handler)
            return server, port
        except OSError:
            continue

    # Fallback garantizado: puerto efímero libre asignado por el sistema operativo
    server = ExclusiveHTTPServer((host, 0), handler)
    return server, int(server.server_address[1])


def open_browser_delayed(url: str, delay: float = 0.6) -> None:
    """Abre el navegador predeterminado unos instantes después de iniciar el servidor."""
    time.sleep(delay)
    try:
        webbrowser.open(url, new=2)
    except Exception:
        pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Inicia el Simulador Financiero en el navegador web local."
    )
    parser.add_argument(
        "--port",
        type=int,
        default=DEFAULT_PORT,
        help=f"Puerto preferido para el servidor local (por defecto: {DEFAULT_PORT}).",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Inicia el servidor sin abrir el navegador automáticamente.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    if not WEB_DIR.is_dir() or not (WEB_DIR / "index.html").is_file():
        print(f"[Error] No se encontró el archivo web/index.html en: {WEB_DIR}", file=sys.stderr)
        return 1

    handler = functools.partial(QuietHandler, directory=str(WEB_DIR))
    server, port = create_server(HOST, args.port, handler)
    url = f"http://{HOST}:{port}/"

    print("=" * 66)
    print("  Simulador Financiero · Coloquio de Matemática Financiera")
    print("  IES Santa María · Tecnicatura Superior en Desarrollo de Software")
    print("=" * 66)
    if port != args.port:
        print(f"  [Info] El puerto {args.port} estaba ocupado; usando puerto libre {port}.")
    print(f"  Aplicación disponible en:  {url}")
    print("  Presioná Ctrl + C para cerrar el servidor.")
    print("=" * 66, flush=True)

    if not args.no_browser:
        threading.Thread(target=open_browser_delayed, args=(url,), daemon=True).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nCerrando el simulador financiero. ¡Éxitos en el coloquio!")
    finally:
        server.server_close()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
