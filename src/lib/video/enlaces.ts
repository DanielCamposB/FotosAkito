/** Dirección para insertar un video de YouTube o Vimeo; null si el enlace no sirve. */
export function insertable(enlace: string): string | null {
  let u: URL;
  try {
    u = new URL(enlace.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www|m)\./, "");
  const partes = u.pathname.split("/").filter(Boolean);

  if (host === "youtube.com" || host === "youtu.be") {
    const id =
      host === "youtu.be" ? partes[0]
      : partes[0] === "watch" ? u.searchParams.get("v")
      : ["shorts", "embed", "live"].includes(partes[0]) ? partes[1]
      : null;
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const i = partes[0] === "video" ? 1 : 0;
    const id = partes[i];
    // Los videos ocultos de Vimeo traen una segunda parte que hay que conservar.
    const h = u.searchParams.get("h") ?? partes[i + 1];
    if (!id || !/^\d+$/.test(id)) return null;
    return `https://player.vimeo.com/video/${id}?autoplay=1${h && /^[0-9a-f]+$/i.test(h) ? `&h=${h}` : ""}`;
  }
  return null;
}
