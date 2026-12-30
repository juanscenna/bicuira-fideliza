/** Aparece na hora em que se toca no menu, enquanto a tela busca os dados. */
export function Carregando() {
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">Carregando…</span>
      <div aria-hidden className="flex flex-col gap-5 motion-safe:animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-restinga/10" />
        <div className="h-16 rounded-2xl bg-restinga/10" />
        <div className="h-64 rounded-2xl bg-restinga/10" />
      </div>
    </div>
  );
}
