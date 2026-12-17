import { fechaLarga } from "@/lib/fechas";

export type DatosAlbum = {
  title: string;
  client_name: string;
  client_email: string;
  expires_at: string | null;
  booking_id: string | null;
  allow_download: boolean;
  is_active: boolean;
};

export function CamposAlbum({ album, reservas }: { album?: DatosAlbum; reservas: { id: string; dia: string; evento: string }[] }) {
  const etiqueta = "flex flex-col gap-2 text-sm font-medium";
  return (
    <>
      <label className={etiqueta}>Título<input className="campo" name="title" required maxLength={120} defaultValue={album?.title} /></label>
      <label className={etiqueta}>Nombre del cliente (opcional)<input className="campo" name="client_name" maxLength={100} defaultValue={album?.client_name} /></label>
      <label className={etiqueta}>Correo del cliente (opcional)<input className="campo" name="client_email" type="email" defaultValue={album?.client_email} /></label>
      <label className={etiqueta}>Disponible hasta (opcional)<input className="campo" name="expires_at" type="date" defaultValue={album?.expires_at ?? ""} /></label>
      <label className={etiqueta}>
        Reserva asociada (opcional)
        <select className="campo" name="booking_id" defaultValue={album?.booking_id ?? ""}>
          <option value="">Ninguna</option>
          {reservas.map((r) => <option key={r.id} value={r.id}>{fechaLarga(r.dia)} · {r.evento}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allow_download" className="size-4 accent-tinta" defaultChecked={album?.allow_download} />
        El cliente puede descargar todas las fotos originales sin pagar
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" className="size-4 accent-tinta" defaultChecked={album?.is_active ?? true} />
        Álbum activo
      </label>
    </>
  );
}
