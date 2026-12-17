// Crea un álbum de prueba con fotos generadas. Uso: npm run album-prueba
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { cifrar, descifrar, huella, nuevaClave } from "../src/lib/albumes/clave.ts";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret } = process.env;
if (!url || !secret) {
  console.error("Faltan las variables de Supabase en .env.local.");
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false } });
const TITULO = "Álbum de prueba";

const existente = await db.from("albums").select("code_encrypted").eq("title", TITULO).maybeSingle();
if (existente.error) throw existente.error;
if (existente.data) {
  console.log(`El álbum de prueba ya existe. Clave: ${descifrar(existente.data.code_encrypted)}`);
  process.exit(0);
}

const clave = nuevaClave();
const album = await db.from("albums").insert({ title: TITULO, code_hash: huella(clave), code_encrypted: cifrar(clave) }).select("id").single();
if (album.error) throw album.error;

const colores = [["#c42b1c", "#121212"], ["#1f4e79", "#0b0b0b"], ["#3f6b3a", "#10160f"], ["#8a5a14", "#1a1208"], ["#5b3a70", "#140d19"], ["#2f6f6a", "#0c1615"]];

const imagen = (ancho, alto, [a, b], texto, marca) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="50%" text-anchor="middle" font-family="Arial" font-size="${ancho / 16}" fill="#fff">${texto}</text>
    ${marca ? `<g transform="rotate(-25 ${ancho / 2} ${alto / 2})" fill="#fff" fill-opacity="0.45" font-family="Arial" font-size="${ancho / 14}" text-anchor="middle">
      <text x="50%" y="25%">FOTOS AKITO</text><text x="50%" y="75%">FOTOS AKITO</text></g>` : ""}
  </svg>`)).jpeg({ quality: 80 }).toBuffer();

async function subir(bucket, ruta, datos) {
  const { error } = await db.storage.from(bucket).upload(ruta, datos, { contentType: "image/jpeg" });
  if (error) throw error;
}

for (const [i, color] of colores.entries()) {
  const nombre = `muestra-${i + 1}.jpg`;
  const texto = `FOTO DE MUESTRA ${i + 1}`;
  const base = `${album.data.id}/${crypto.randomUUID()}`;
  const rutas = { original_path: `${base}.jpg`, standard_path: `${base}-2048.jpg`, preview_path: `${base}.jpg` };
  await subir("album-originales", rutas.original_path, await imagen(3000, 2000, color, texto, false));
  await subir("album-originales", rutas.standard_path, await imagen(2048, 1365, color, texto, false));
  await subir("album-vistas", rutas.preview_path, await imagen(1000, 667, color, texto, true));
  const { error } = await db.from("album_photos").insert({ album_id: album.data.id, name: nombre, ...rutas });
  if (error) throw error;
}
console.log(`Álbum de prueba creado. Clave: ${clave}`);
