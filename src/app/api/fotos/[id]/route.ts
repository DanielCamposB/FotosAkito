import { NextResponse } from "next/server";
import { z } from "zod";
import { albumAbierto, enlaceTemporal } from "@/lib/albumes/servidor";
import { createAdminClient } from "@/lib/supabase/admin";

// Descarga del original desde un álbum que la permite.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.guid().safeParse((await params).id);
  const album = await albumAbierto();
  if (!id.success || !album?.allow_download) return new NextResponse("No disponible", { status: 404 });
  const { data } = await createAdminClient().from("album_photos").select("name, original_path").eq("id", id.data).eq("album_id", album.id).maybeSingle();
  const url = data && (await enlaceTemporal("album-originales", data.original_path, 60, data.name));
  return url ? NextResponse.redirect(url) : new NextResponse("No disponible", { status: 404 });
}
