import "server-only";

/** Envía con Resend. Sin clave no envía nada: deja constancia en la consola. Nunca interrumpe la compra; devuelve si salió. */
export async function enviarCorreo(para: string, asunto: string, html: string) {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) {
    console.info(`[correo no enviado: falta RESEND_API_KEY] ${asunto}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM, to: [para], subject: asunto, html }),
    });
    if (!res.ok) console.error(`Resend respondió ${res.status}: ${asunto}`);
    return res.ok;
  } catch {
    console.error(`No se pudo contactar a Resend: ${asunto}`);
    return false;
  }
}
