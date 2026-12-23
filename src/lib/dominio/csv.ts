/** Uma célula de planilha CSV, segura para abrir no Excel e no Google Sheets. */
export const celula = (v: string | number) => {
  const t = String(v);
  // evita fórmulas ao abrir no Excel/Sheets
  const seguro = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
  // sempre entre aspas: nem ";" nem "," dentro de um nome abrem uma célula nova, seja qual for o separador do programa
  return `"${seguro.replace(/"/g, '""')}"`;
};
