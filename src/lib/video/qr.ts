import QRCode from "qrcode";

export type OpcionesQr = { oscuro: string; claro: string; logo?: string };
export const QR_BASE: OpcionesQr = { oscuro: "#121212", claro: "#ffffff" };

const MARGEN = 4; // zona blanca que piden los lectores, en módulos

const luz = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Muchas cámaras no leen un QR con poco contraste o claro sobre oscuro. */
export const colorLegible = ({ oscuro, claro }: OpcionesQr) => (luz(claro) + 0.05) / (luz(oscuro) + 0.05) >= 4;

/** El mismo SVG sirve para la vista previa, la descarga y (dibujado en un lienzo) el PNG. */
export function svgQr(texto: string, { oscuro, claro, logo }: OpcionesQr, lado = 1200) {
  // Con logo se usa la corrección más alta, que tolera la parte tapada.
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: logo ? "H" : "M" });
  const n = modules.size;
  const total = n + MARGEN * 2;
  let puntos = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) if (modules.get(y, x)) puntos += `M${x + MARGEN} ${y + MARGEN}h1v1h-1z`;
  }
  const marco = n * 0.24;
  const imagen = n * 0.2;
  const centro = (t: number) => (total - t) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${total} ${total}">` +
    `<rect width="${total}" height="${total}" fill="${claro}"/>` +
    `<path fill="${oscuro}" shape-rendering="crispEdges" d="${puntos}"/>` +
    (logo
      ? `<rect x="${centro(marco)}" y="${centro(marco)}" width="${marco}" height="${marco}" fill="${claro}"/>` +
        `<image x="${centro(imagen)}" y="${centro(imagen)}" width="${imagen}" height="${imagen}" href="${logo}"/>`
      : "") +
    `</svg>`
  );
}
