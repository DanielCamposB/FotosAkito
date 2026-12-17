// Claves de álbum. Sin dependencias de Next para poder usarlo en scripts y pruebas.
import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// Sin 0/O, 1/I/L: se dictan por teléfono.
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function secreto(uso: string) {
  const base = process.env.ALBUM_SECRET;
  if (!base || base.length < 32) throw new Error("Falta ALBUM_SECRET, de 32 caracteres o más (ver README).");
  return createHmac("sha256", base).update(uso).digest();
}

export const nuevaClave = () => {
  const c = Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
  return `${c.slice(0, 4)}-${c.slice(4)}`;
};

/** Acepta la clave escrita con o sin guion, espacios o minúsculas. */
export const normalizar = (clave: string) => clave.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const huella = (clave: string) => createHmac("sha256", secreto("huella")).update(normalizar(clave)).digest("hex");

export function cifrar(texto: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", secreto("cifrado"), iv);
  const datos = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), datos]).toString("base64");
}

export function descifrar(cifrado: string) {
  const b = Buffer.from(cifrado, "base64");
  const d = createDecipheriv("aes-256-gcm", secreto("cifrado"), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

const firma = (datos: string) => createHmac("sha256", secreto("sesion")).update(datos).digest("base64url");

/** Sesión de álbum. Incluye la huella: cambiar la clave cierra las sesiones abiertas. */
export function firmarSesion(albumId: string, hash: string, venceEn: number) {
  const datos = `${albumId}.${venceEn}`;
  return `${datos}.${firma(`${datos}.${hash}`)}`;
}

export const albumDeSesion = (token: string) => token.split(".")[0];

export function sesionValida(token: string, hash: string, ahora: number) {
  const [id, vence, f] = token.split(".");
  if (!id || !f || !(Number(vence) > ahora)) return false;
  const esperada = Buffer.from(firma(`${id}.${vence}.${hash}`));
  const recibida = Buffer.from(f);
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}
