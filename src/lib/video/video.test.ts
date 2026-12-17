import { describe, expect, it } from "vitest";
import { insertable } from "./enlaces";
import { colorLegible, QR_BASE, svgQr } from "./qr";

describe("enlaces de video", () => {
  it("reconoce YouTube y Vimeo", () => {
    const youtube = "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0";
    for (const e of ["https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3", "https://youtu.be/aqz-KE-bpKQ?si=x", "https://m.youtube.com/shorts/aqz-KE-bpKQ"]) {
      expect(insertable(e)).toBe(youtube);
    }
    expect(insertable("https://vimeo.com/76979871")).toBe("https://player.vimeo.com/video/76979871?autoplay=1");
    expect(insertable("https://vimeo.com/76979871/ab12cd")).toContain("&h=ab12cd");
  });

  it("rechaza lo demás", () => {
    for (const e of ["", "hola", "javascript:alert(1)", "https://youtube.com.otro.cl/watch?v=aqz-KE-bpKQ", "https://youtube.com/watch?v=corto", "https://drive.google.com/file/d/1"]) {
      expect(insertable(e)).toBeNull();
    }
  });
});

describe("QR", () => {
  it("genera el SVG con colores y logo", () => {
    const svg = svgQr("https://fotosakito.cl/v/demo01", { ...QR_BASE, logo: "data:image/png;base64,AAAA" });
    expect(svg).toContain('fill="#121212"');
    expect(svg).toContain('href="data:image/png;base64,AAAA"');
    expect(svgQr("https://fotosakito.cl/v/demo01", QR_BASE)).not.toContain("<image");
  });

  it("avisa si los colores no se van a leer", () => {
    expect(colorLegible(QR_BASE)).toBe(true);
    expect(colorLegible({ oscuro: "#ffffff", claro: "#121212" })).toBe(false);
    expect(colorLegible({ oscuro: "#999999", claro: "#ffffff" })).toBe(false);
  });
});
