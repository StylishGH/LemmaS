export default function AppLoading() {
  return (
    <div className="at-pagina animate-pulse space-y-6" aria-busy="true" aria-label="Carregando">
      <div className="space-y-3">
        <div className="h-8 w-64 bg-[var(--leve)]" />
        <div className="h-4 w-full max-w-xl bg-[var(--leve)]" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="min-h-[140px] border border-[var(--linha)] bg-[var(--folha)] p-5 space-y-3"
          >
            <div className="h-5 w-2/3 bg-[var(--leve)]" />
            <div className="h-4 w-full bg-[var(--leve)]" />
            <div className="h-4 w-4/5 bg-[var(--leve)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
