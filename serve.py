"""Server resmi website download Alarm Tilawah v1.0.39.

Fitur:
- Melayani seluruh file statis dari folder website/
- Memetakan /downloads/AlarmTilawah-v1.0.39.apk otomatis ke downloads/ atau parent folder
  dengan dukungan HTTP Range (206 Partial Content).
- Menyediakan endpoint /api/info.json berisi URL server & LAN Wi-Fi aktif.
"""

from __future__ import annotations

import json
import mimetypes
import os
import re
import socket
import sys
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

WEB_ROOT = Path(__file__).resolve().parent
APK_NAME = "AlarmTilawah-v1.0.39.apk"
APK_ROUTE = f"/downloads/{APK_NAME}"
APK_SHA256 = "472f123c8b459e1a45522c17f2e31956d1b218ee9d2731eb07d7a6c19a7576cc"

HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", "23654"))

mimetypes.add_type("font/ttf", ".ttf")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("audio/wav", ".wav")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/jpeg", ".jpg")
mimetypes.add_type("image/jpeg", ".jpeg")
mimetypes.add_type("application/vnd.android.package-archive", ".apk")


def resolve_apk_source() -> Path:
    candidates = [
        WEB_ROOT / "downloads" / APK_NAME,
        WEB_ROOT.parent / APK_NAME,
    ]
    for c in candidates:
        if c.exists():
            return c
    return candidates[1]


def detect_lan_ips() -> list[str]:
    ips: set[str] = set()
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        if ip and not ip.startswith("127."):
            ips.add(ip)
    except OSError:
        pass
    try:
        for res in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = res[4][0]
            if ip and not ip.startswith("127."):
                ips.add(ip)
    except OSError:
        pass
    return sorted(ips)


class AlarmTilawahHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def do_HEAD(self):
        path = unquote(urlparse(self.path).path)
        if path == APK_ROUTE:
            self._serve_apk(head_only=True)
            return
        if path == "/api/info.json":
            self._serve_info(head_only=True)
            return
        super().do_HEAD()

    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path == APK_ROUTE:
            self._serve_apk(head_only=False)
            return
        if path == "/api/info.json":
            self._serve_info(head_only=False)
            return
        super().do_GET()

    def _serve_info(self, head_only: bool = False):
        apk_src = resolve_apk_source()
        port = self.server.server_port
        req_host = (self.headers.get("Host") or "").strip()
        ips = detect_lan_ips()
        urls: list[str] = []

        if "192.168.18.115" in ips or "192.168.18.115" in req_host:
            urls.append(f"http://192.168.18.115:{port}")
        if req_host and not req_host.startswith("localhost") and not req_host.startswith("127."):
            candidate = f"http://{req_host}"
            if candidate not in urls:
                urls.append(candidate)
        for ip in ips:
            u = f"http://{ip}:{port}"
            if u not in urls:
                urls.append(u)
        if not urls:
            urls.append(f"http://localhost:{port}")

        primary_url = urls[0]
        payload = json.dumps(
            {
                "app": "Alarm Tilawah",
                "version": "1.0.39",
                "build": 40,
                "apk_name": APK_NAME,
                "apk_exists": apk_src.exists(),
                "apk_size": apk_src.stat().st_size if apk_src.exists() else 0,
                "sha256": APK_SHA256,
                "primary_url": primary_url,
                "lan_urls": urls,
                "download_path": APK_ROUTE,
            },
            ensure_ascii=False,
        ).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if not head_only:
            self.wfile.write(payload)

    def _serve_apk(self, head_only: bool = False):
        apk_src = resolve_apk_source()
        if not apk_src.exists():
            self.send_error(HTTPStatus.NOT_FOUND, f"APK tidak ditemukan: {apk_src}")
            return

        file_size = apk_src.stat().st_size
        range_header = self.headers.get("Range")
        start = 0
        end = file_size - 1
        status = HTTPStatus.OK

        if range_header:
            m = re.match(r"bytes=(\d*)-(\d*)", range_header.strip())
            if m:
                g_start, g_end = m.group(1), m.group(2)
                if g_start == "" and g_end != "":
                    suffix = int(g_end)
                    start = max(0, file_size - suffix)
                else:
                    start = int(g_start) if g_start else 0
                    end = int(g_end) if g_end else file_size - 1
                if start >= file_size or end < start:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                status = HTTPStatus.PARTIAL_CONTENT

        length = end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", "application/vnd.android.package-archive")
        self.send_header("Content-Disposition", f'attachment; filename="{APK_NAME}"')
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if status == HTTPStatus.PARTIAL_CONTENT:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()

        if head_only:
            return

        with open(apk_src, "rb") as f:
            f.seek(start)
            remaining = length
            chunk_size = 256 * 1024
            while remaining > 0:
                chunk = f.read(min(chunk_size, remaining))
                if not chunk:
                    break
                try:
                    self.wfile.write(chunk)
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    break
                remaining -= len(chunk)

    def log_message(self, format: str, *args):
        sys.stdout.write(f"[WEB] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()


def main():
    port = PORT
    httpd = ThreadingHTTPServer((HOST, port), AlarmTilawahHandler)
    apk_src = resolve_apk_source()
    ips = detect_lan_ips()
    print("=" * 60)
    print(f"Alarm Tilawah Download Server v1.0.39 aktif di port {port}")
    print(f"  Lokal : http://localhost:{port}")
    for ip in ips:
        print(f"  LAN   : http://{ip}:{port}")
    print(f"  APK   : {apk_src} ({'ADA' if apk_src.exists() else 'TIDAK ADA'})")
    print("=" * 60)
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")


if __name__ == "__main__":
    main()
