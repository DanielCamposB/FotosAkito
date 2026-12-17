"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Geist } from "next/font/google";
import {
  IconCalendar, IconExternalLink, IconHome, IconLayoutDashboard, IconLogout, IconPackage, IconPhoto, IconQrcode, IconSettings, IconShoppingBag, IconTicket,
} from "@tabler/icons-react";
import { BotonTema } from "@/components/Tema";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";

const geist = Geist({ subsets: ["latin"] });

type Enlace = readonly [string, string, typeof IconHome];

const grupos: readonly (readonly [string, readonly Enlace[]])[] = [
  ["", [["/admin", "Resumen", IconLayoutDashboard]]],
  ["Tienda", [["/admin/productos", "Productos", IconPackage], ["/admin/pedidos", "Pedidos", IconShoppingBag], ["/admin/cupones", "Cupones", IconTicket]]],
  ["Trabajo", [["/admin/reservas", "Reservas", IconCalendar], ["/admin/albumes", "Álbumes", IconPhoto], ["/admin/videos", "Videos y QR", IconQrcode]]],
  ["Sitio", [["/admin/contenido", "Contenido del inicio", IconHome], ["/admin/configuracion", "Configuración", IconSettings]]],
];

const activo = (ruta: string, href: string) => (href === "/admin" ? ruta === href : ruta.startsWith(href));

function Menu({ salir }: { salir: () => Promise<void> }) {
  const ruta = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon" className={geist.className}>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 py-1 font-semibold whitespace-nowrap">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-coral text-white">A</span>
          <span className="group-data-[collapsible=icon]:hidden">Fotos Akito</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Panel">
          {grupos.map(([grupo, enlaces]) => (
            <SidebarGroup key={grupo || "inicio"} className="py-1">
              {grupo && <SidebarGroupLabel>{grupo}</SidebarGroupLabel>}
              <SidebarMenu>
                {enlaces.map(([href, texto, Icono]) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={activo(ruta, href)} tooltip={texto}>
                      <Link href={href} onClick={() => setOpenMobile(false)} aria-current={activo(ruta, href) ? "page" : undefined}>
                        <Icono className="group-data-[active=true]/menu-button:text-coral" />
                        <span>{texto}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <form action={salir}>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton type="submit" tooltip="Cerrar sesión" className="cursor-pointer">
                <IconLogout />
                <span>Cerrar sesión</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}

type Props = { salir: () => Promise<void>; abierto: boolean; children: React.ReactNode };

/** Marco del panel (shadcn/ui): menú lateral que se contrae a iconos y barra superior. */
export function Panel({ salir, abierto, children }: Props) {
  const ruta = usePathname();
  const seccion = grupos.flatMap(([, enlaces]) => enlaces).find(([href]) => activo(ruta, href))?.[1];

  return (
    <SidebarProvider defaultOpen={abierto} className={`panel ${geist.className}`}>
      <Menu salir={salir} />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background px-4">
          <SidebarTrigger className="cursor-pointer border" />
          <p className="border-l pl-3 text-sm text-muted-foreground">Panel{seccion && ` / ${seccion}`}</p>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="flex h-9 items-center gap-2 rounded-lg border px-3 text-sm hover:bg-accent">
              <IconExternalLink size={16} /> <span className="max-sm:sr-only">Ver sitio</span>
            </Link>
            <BotonTema className="rounded-lg! border-border!" />
          </div>
        </header>
        <div key={ruta} className="entrar p-4 sm:p-7">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
