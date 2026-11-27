"""Genera los iconos de la app (PNG y SVG) sin instalar nada: solo Python.

Diseño: una pelota naranja con su costura clara, sobre el fondo oscuro de la app.

Uso (desde la carpeta del proyecto):
    py herramientas/generar_iconos.py

Crea en la carpeta iconos/:
    icono.svg               dibujo original (vectorial)
    icono-192.png           icono normal 192x192
    icono-512.png           icono normal 512x512
    icono-maskable-512.png  versión "maskable": la pelota más chica, para que Android
                            pueda recortarla en círculo o gota sin cortar el dibujo
    apple-touch-icon.png    180x180 para la pantalla de inicio del iPhone
"""

import math
import os
import struct
import zlib

# Colores de la app (styles.css, modo oscuro)
FONDO = (0x16, 0x13, 0x0F)    # --fondo
PELOTA = (0xF0, 0x8A, 0x5D)   # --acento
COSTURA = (0xF6, 0xF3, 0xEE)  # --fondo del modo claro

CARPETA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "iconos")


def geometria(radio):
    """Medidas en unidades de 0 a 1 (1 = lado del icono)."""
    c = 0.5
    return {
        "c": c,
        "r": radio,
        # Cada costura es un arco de círculo grande centrado fuera de la pelota
        "costuras": [(c - 1.32 * radio, c), (c + 1.32 * radio, c)],
        "r_costura": 0.98 * radio,
        "grosor": 0.11 * radio,
    }


def dibujar_png(tamano, radio, ruta):
    g = geometria(radio)
    c, r = g["c"], g["r"]
    rc, medio = g["r_costura"], g["grosor"] / 2
    filas = []
    for y in range(tamano):
        fila = bytearray([0])  # tipo de filtro 0 por fila
        py = (y + 0.5) / tamano
        for x in range(tamano):
            px = (x + 0.5) / tamano
            # Distancia con signo al borde de la pelota (negativa = dentro)
            d_pelota = math.hypot(px - c, py - c) - r
            cubre_pelota = min(1.0, max(0.0, 0.5 - d_pelota * tamano))
            # Costura: la franja más cercana, recortada dentro de la pelota
            d_costura = min(abs(math.hypot(px - cx, py - cy) - rc) - medio for cx, cy in g["costuras"])
            d_costura = max(d_costura, d_pelota + 0.004)
            cubre_costura = min(1.0, max(0.0, 0.5 - d_costura * tamano))
            color = []
            for i in range(3):
                v = FONDO[i] + (PELOTA[i] - FONDO[i]) * cubre_pelota
                v = v + (COSTURA[i] - v) * cubre_costura
                color.append(int(round(v)))
            fila.extend(color)
        filas.append(bytes(fila))
    escribir_png(ruta, tamano, b"".join(filas))


def escribir_png(ruta, tamano, datos):
    def bloque(tipo, contenido):
        return (struct.pack(">I", len(contenido)) + tipo + contenido
                + struct.pack(">I", zlib.crc32(tipo + contenido) & 0xFFFFFFFF))

    cabecera = struct.pack(">IIBBBBB", tamano, tamano, 8, 2, 0, 0, 0)  # 8 bits, RGB, sin transparencia
    png = (b"\x89PNG\r\n\x1a\n" + bloque(b"IHDR", cabecera)
           + bloque(b"IDAT", zlib.compress(datos, 9)) + bloque(b"IEND", b""))
    with open(ruta, "wb") as f:
        f.write(png)


def escribir_svg(ruta, radio):
    g = geometria(radio)
    s = 512
    c, r = g["c"] * s, g["r"] * s

    def hexa(color):
        return "#%02x%02x%02x" % color

    arcos = "".join(
        '<circle cx="%.2f" cy="%.2f" r="%.2f"/>' % (cx * s, cy * s, g["r_costura"] * s)
        for cx, cy in g["costuras"]
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}">'
        '<rect width="{s}" height="{s}" fill="{fondo}"/>'
        '<clipPath id="p"><circle cx="{c:.2f}" cy="{c:.2f}" r="{r:.2f}"/></clipPath>'
        '<circle cx="{c:.2f}" cy="{c:.2f}" r="{r:.2f}" fill="{pelota}"/>'
        '<g clip-path="url(#p)" fill="none" stroke="{costura}" stroke-width="{w:.2f}">{arcos}</g>'
        "</svg>\n"
    ).format(s=s, c=c, r=r, w=g["grosor"] * s, arcos=arcos,
             fondo=hexa(FONDO), pelota=hexa(PELOTA), costura=hexa(COSTURA))
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(svg)


if __name__ == "__main__":
    os.makedirs(CARPETA, exist_ok=True)
    NORMAL = 0.36      # radio de la pelota en los iconos normales
    MASKABLE = 0.29    # más chica: queda dentro de la zona segura (círculo de radio 0.40)
    trabajos = [
        ("icono-192.png", 192, NORMAL),
        ("icono-512.png", 512, NORMAL),
        ("icono-maskable-512.png", 512, MASKABLE),
        ("apple-touch-icon.png", 180, NORMAL),
    ]
    for nombre, tamano, radio in trabajos:
        dibujar_png(tamano, radio, os.path.join(CARPETA, nombre))
        print("listo:", nombre)
    escribir_svg(os.path.join(CARPETA, "icono.svg"), NORMAL)
    print("listo: icono.svg")
