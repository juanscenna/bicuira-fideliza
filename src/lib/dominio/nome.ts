// Confirmação de identidade ao recuperar o cartão: celular + primeiro nome do cadastro.

/** "  João Pedro" → "joao" (sem acento, minúsculo, só letras). Vazio → "". */
export function primeiroNome(nome: string): string {
  const palavra = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().split(/\s+/)[0] ?? "";
  return palavra.replace(/[^a-z]/g, "");
}

/** O primeiro nome digitado bate com o do cadastro? (ignora maiúsculas, acentos e sobrenomes) */
export function mesmoPrimeiroNome(digitado: string, cadastrado: string): boolean {
  const a = primeiroNome(digitado);
  return a.length >= 2 && a === primeiroNome(cadastrado);
}
