/** Webpay recibe el token por un formulario POST. */
export function irAPagar(url: string, token: string) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  const campo = document.createElement("input");
  campo.type = "hidden";
  campo.name = "token_ws";
  campo.value = token;
  form.append(campo);
  document.body.append(form);
  form.submit();
}
