"use client";

export function OperationsUnavailable() {
  return (
    <main className="route-state" aria-labelledby="operations-unavailable-title">
      <span className="state-code">Interrupción temporal</span>
      <h1 id="operations-unavailable-title">El servicio de operaciones no está disponible.</h1>
      <p>No pudimos cargar tu espacio de trabajo. Espera un momento y vuelve a intentarlo.</p>
      <div className="state-actions">
        <button className="primary-action" onClick={() => window.location.reload()}>Reintentar <span>↗</span></button>
      </div>
    </main>
  );
}
