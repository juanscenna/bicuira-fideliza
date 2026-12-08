// Serviços de push dos navegadores (Chrome/Android/Samsung/Opera, Firefox, Safari/iPhone, Edge).
// Qualquer outro endereço é recusado: o servidor nunca faz chamadas para sites desconhecidos.
const SERVICOS_PUSH = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

/** O endereço de inscrição é de um serviço de push conhecido (https, sem porta estranha)? */
export function endpointPushValido(endpoint: string) {
  if (endpoint.length > 1000) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  return SERVICOS_PUSH.some((r) => r.test(url.hostname));
}
