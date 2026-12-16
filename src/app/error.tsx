"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="shell prose-page">
      <h1>No pudimos cargar esta página.</h1>
      <p>Comprueba la configuración del servicio o vuelve a intentarlo.</p>
      <button className="button primary" onClick={reset}>
        Intentar de nuevo
      </button>
    </main>
  );
}
