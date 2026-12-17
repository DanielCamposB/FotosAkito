// Junta las migraciones en un solo archivo para pegarlo en el editor SQL de Supabase. Uso: npm run db:script
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const carpeta = new URL("../supabase/migrations/", import.meta.url);
const migraciones = readdirSync(carpeta).filter((f) => f.endsWith(".sql")).sort();

const partes = migraciones.map((f) => `-- ===== ${f} =====\n${readFileSync(new URL(f, carpeta), "utf8").trim()}\n`);
const versiones = migraciones.map((f) => {
  const [, version, nombre] = f.match(/^(\d+)_(.+)\.sql$/);
  return `('${version}', '${nombre}')`;
});

const sql = `-- Fotos Akito: estructura completa de la base de datos.
-- ARCHIVO GENERADO con \`npm run db:script\` a partir de supabase/migrations: no lo edites.
-- Para un proyecto de Supabase NUEVO: SQL Editor, pegar todo y Run. Después, supabase/seed.sql.
-- Va en una transacción: si algo falla, no queda nada a medias.

begin;

${partes.join("\n")}
-- Deja anotadas las migraciones para que \`supabase db push\` no las repita.
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
insert into supabase_migrations.schema_migrations (version, name) values
${versiones.join(",\n")}
on conflict (version) do nothing;

commit;
`;

writeFileSync(new URL("../supabase/crear-base.sql", import.meta.url), sql.replace(/\r\n/g, "\n"));
console.log(`supabase/crear-base.sql generado con ${migraciones.length} migraciones.`);
