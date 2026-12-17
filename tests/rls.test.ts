// Comprueba los permisos contra una base Supabase local en marcha.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const opts = { auth: { persistSession: false } };

// Crea y borra usuarios: solo se permite contra la base local.
describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("permisos (RLS)", () => {
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);
  const anon = createClient(url, publishable, opts);
  const cliente = createClient(url, publishable, opts);
  const email = `cliente-${Date.now()}@prueba.test`;
  const password = crypto.randomUUID();
  let id: string;

  beforeAll(async () => {
    const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    id = data.user.id;
    const login = await cliente.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    await service.from("site_settings").upsert({ key: "secreto-prueba", value: {}, is_public: false });
  });

  afterAll(async () => {
    await service.from("site_settings").delete().eq("key", "secreto-prueba");
    await service.auth.admin.deleteUser(id);
  });

  it("el visitante solo lee ajustes públicos", async () => {
    const { data } = await anon.from("site_settings").select("key");
    expect(data?.map((r) => r.key)).toContain("contacto");
    expect(data?.map((r) => r.key)).not.toContain("secreto-prueba");
  });

  it("el visitante no ve perfiles", async () => {
    const { data, error } = await anon.from("profiles").select("id");
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("un cliente no puede hacerse administrador", async () => {
    const { error } = await cliente.from("profiles").update({ role: "admin" }).eq("id", id);
    expect(error).not.toBeNull();
  });

  it("un cliente no puede cambiar la configuración", async () => {
    await cliente.from("site_settings").update({ value: { x: 1 } }).eq("key", "contacto");
    const { data } = await service.from("site_settings").select("value").eq("key", "contacto").single();
    expect(data?.value).not.toEqual({ x: 1 });
  });

  it("el visitante no ve contenido oculto", async () => {
    const id = crypto.randomUUID();
    await service.from("works").insert({ id, image_path: "x", title: "oculto", is_active: false });
    const { data } = await anon.from("works").select("id").eq("id", id);
    await service.from("works").delete().eq("id", id);
    expect(data).toEqual([]);
  });

  it("un cliente no puede publicar contenido ni subir fotos", async () => {
    const alta = await cliente.from("works").insert({ image_path: "x", title: "intruso" });
    expect(alta.error).not.toBeNull();
    const archivo = new Blob(["x"], { type: "image/webp" });
    const subida = await cliente.storage.from("publico").upload(`prueba/${Date.now()}.webp`, archivo);
    expect(subida.error).not.toBeNull();
  });

  it("ocultar un producto oculta también sus precios", async () => {
    const producto = "70000000-0000-0000-0000-000000000002";
    await service.from("products").update({ is_active: false }).eq("id", producto);
    const productos = await anon.from("products").select("id").eq("id", producto);
    const precios = await anon.from("product_variants").select("id").eq("product_id", producto);
    await service.from("products").update({ is_active: true }).eq("id", producto);
    expect(productos.data).toEqual([]);
    expect(precios.data).toEqual([]);
  });

  it("un cliente no puede cambiar precios", async () => {
    const id = "80000000-0000-0000-0000-000000000003";
    await cliente.from("product_variants").update({ price_clp: 1 }).eq("id", id);
    const { data } = await service.from("product_variants").select("price_clp").eq("id", id).single();
    expect(data?.price_clp).not.toBe(1);
  });
});

describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("pedidos y pagos", () => {
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);
  const anon = createClient(url, publishable, opts);
  const ref = `prueba-${crypto.randomUUID()}`;
  let id: string;

  beforeAll(async () => {
    const { data, error } = await service
      .from("orders")
      .insert({ customer_name: "Prueba", email: "p@prueba.test", phone: "12345678", delivery: "retiro", subtotal: 1000, shipping: 0, discount: 0, total: 1000 })
      .select("id")
      .single();
    if (error) throw error;
    id = data.id;
    await service.from("payments").insert({ order_id: id, provider: "webpay", provider_ref: ref, buy_order: "FA-P", amount: 1000 });
  });
  afterAll(async () => {
    await service.from("orders").delete().eq("id", id);
  });

  const confirmar = (monto: number) => service.rpc("confirmar_pago", { p_ref: ref, p_aprobado: true, p_monto: monto, p_respuesta: {} });
  const estado = async () => (await service.from("orders").select("status").eq("id", id).single()).data?.status;

  it("el visitante no ve pedidos ni cupones, ni puede confirmar pagos", async () => {
    expect((await anon.from("orders").select("id")).error).not.toBeNull();
    expect((await anon.from("coupons").select("id")).error).not.toBeNull();
    expect((await anon.rpc("confirmar_pago", { p_ref: ref, p_aprobado: true, p_monto: 1000, p_respuesta: {} })).error).not.toBeNull();
  });

  it("un monto distinto no marca el pedido como pagado", async () => {
    await confirmar(1);
    expect(await estado()).toBe("pendiente_pago");
  });

  it("confirma una sola vez", async () => {
    const primera = await confirmar(1000);
    const segunda = await confirmar(1000);
    expect(primera.data?.[0].recien_pagado).toBe(true);
    expect(segunda.data?.[0].recien_pagado).toBe(false);
    expect(await estado()).toBe("pagado");
  });
});

describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("reservas", () => {
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);
  const anon = createClient(url, publishable, opts);
  const dia = "2099-03-10";
  const pedidos: string[] = [];
  const items: string[] = [];

  beforeAll(async () => {
    for (let i = 0; i < 2; i++) {
      const pedido = await service
        .from("orders")
        .insert({ customer_name: "Prueba", email: "p@prueba.test", phone: "12345678", delivery: "retiro", subtotal: 1000, shipping: 0, discount: 0, total: 1000 })
        .select("id")
        .single();
      if (pedido.error) throw pedido.error;
      pedidos.push(pedido.data.id);
      const item = await service
        .from("order_items")
        .insert({ order_id: pedido.data.id, product_name: "Evento", variant_name: "Prueba", unit_price: 1000, quantity: 1 })
        .select("id")
        .single();
      items.push(item.data!.id);
    }
  });
  afterAll(async () => {
    await service.from("orders").delete().in("id", pedidos);
    await service.from("blocked_dates").delete().gte("day", "2099-01-01");
  });

  const retener = (i: number, fecha = dia) => service.rpc("retener_fecha", { p_item: items[i], p_fecha: fecha });
  const ocupados = async () => (await anon.rpc("dias_ocupados", { p_desde: "2099-01-01", p_hasta: "2099-12-31" })).data;
  const estado = async (i: number) => (await service.from("bookings").select("status").eq("order_item_id", items[i]).single()).data?.status;

  it("no permite dos reservas el mismo día", async () => {
    expect((await retener(0)).error).toBeNull();
    expect((await retener(1)).error).not.toBeNull();
    expect(await ocupados()).toContain(dia);
  });

  it("el visitante no ve reservas ni puede retener", async () => {
    expect((await anon.from("bookings").select("id")).error).not.toBeNull();
    expect((await anon.rpc("retener_fecha", { p_item: items[1], p_fecha: "2099-04-01" })).error).not.toBeNull();
  });

  it("no se bloquea un día con reserva ni se reserva un día bloqueado", async () => {
    expect((await service.from("blocked_dates").insert({ day: dia })).error).not.toBeNull();
    await service.from("blocked_dates").insert({ day: "2099-05-05" });
    expect((await retener(1, "2099-05-05")).error).not.toBeNull();
  });

  it("no retiene fechas pasadas", async () => {
    expect((await retener(1, "2020-01-01")).error).not.toBeNull();
  });

  it("una retención vencida libera el día, y pagar confirma la reserva", async () => {
    await service.from("bookings").update({ hold_expires_at: "2000-01-01" }).eq("order_item_id", items[0]);
    expect(await ocupados()).not.toContain(dia);
    expect((await retener(1)).error).toBeNull();
    expect((await service.rpc("renovar_reservas", { p_pedido: pedidos[0] })).data).toBe(false);
    await service.from("orders").update({ status: "pagado" }).eq("id", pedidos[1]);
    expect(await estado(1)).toBe("confirmada");
    await service.from("orders").update({ status: "cancelado" }).eq("id", pedidos[1]);
    expect(await estado(1)).toBe("cancelada");
    expect(await ocupados()).not.toContain(dia);
  });
});

describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("álbumes", () => {
  const anon = createClient(url, publishable, opts);
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);

  it("el visitante no lee álbumes, fotos ni archivos privados", async () => {
    const ruta = `prueba/${crypto.randomUUID()}.jpg`;
    await service.storage.from("album-originales").upload(ruta, new Blob(["x"], { type: "image/jpeg" }));
    expect((await anon.from("albums").select("id")).error).not.toBeNull();
    expect((await anon.from("album_photos").select("id")).error).not.toBeNull();
    expect((await anon.storage.from("album-originales").download(ruta)).error).not.toBeNull();
    expect((await anon.storage.from("album-originales").createSignedUrl(ruta, 60)).error).not.toBeNull();
    await service.storage.from("album-originales").remove([ruta]);
  });
});

describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("límite de intentos", () => {
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);

  it("corta después del máximo", async () => {
    const p_key = `prueba:${crypto.randomUUID()}`;
    const pedir = async () => (await service.rpc("permitir", { p_key, p_max: 2, p_minutos: 10 })).data;
    expect([await pedir(), await pedir(), await pedir()]).toEqual([true, true, false]);
  });
});

describe.skipIf(!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? ""))("videos", () => {
  const anon = createClient(url, publishable, opts);
  const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);
  const slug = `t${Date.now().toString(36)}`;
  const vistas = async () => (await service.from("videos").select("views").eq("slug", slug).single()).data?.views;

  beforeAll(async () => {
    const { error } = await service.from("videos").insert({ slug, title: "Prueba", source: "enlace", url: "https://youtu.be/aqz-KE-bpKQ" });
    if (error) throw error;
  });
  afterAll(async () => {
    await service.from("videos").delete().eq("slug", slug);
  });

  it("el visitante no lista videos, no suma vistas ni baja archivos", async () => {
    const ruta = `${crypto.randomUUID()}.mp4`;
    expect((await service.storage.from("videos").upload(ruta, new Blob(["x"], { type: "video/mp4" }))).error).toBeNull();
    expect((await anon.from("videos").select("slug")).error).not.toBeNull();
    expect((await anon.rpc("contar_vista", { p_slug: slug })).error).not.toBeNull();
    expect((await anon.storage.from("videos").download(ruta)).error).not.toBeNull();
    await service.storage.from("videos").remove([ruta]);
  });

  it("solo se cuentan reproducciones de videos activos", async () => {
    await service.rpc("contar_vista", { p_slug: slug });
    expect(await vistas()).toBe(1);
    await service.from("videos").update({ is_active: false }).eq("slug", slug);
    await service.rpc("contar_vista", { p_slug: slug });
    expect(await vistas()).toBe(1);
  });
});
