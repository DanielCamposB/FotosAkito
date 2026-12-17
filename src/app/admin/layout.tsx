import type { Metadata } from "next";
import { cookies } from "next/headers";
import { salir } from "@/app/ingresar/actions";
import { Panel } from "@/components/admin/Panel";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  // El menú recuerda si quedó contraído.
  const abierto = (await cookies()).get("sidebar_state")?.value !== "false";
  return <Panel salir={salir} abierto={abierto}>{children}</Panel>;
}
