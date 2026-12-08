export function ResourceState({ loading, error, onRetry }: { loading: boolean; error?: string; onRetry: () => void }) {
  if (loading) return <div className="resource-state" role="status"><span className="spinner" />Carregando sua arena…</div>;
  if (error) return <div className="resource-state"><p className="alert error" role="alert">{error}</p><button className="button secondary" onClick={onRetry}>Tentar novamente</button></div>;
  return null;
}
