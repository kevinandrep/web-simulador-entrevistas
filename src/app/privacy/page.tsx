import { Header } from "@/components/header";
import { LIVE_DURATION_MINUTES, PRACTICE_LIMITS } from "@/lib/limits";
export default function Privacy() {
  return (
    <>
      <Header />
      <main className="shell prose-page">
        <span className="eyebrow">Antes de encender el micrófono</span>
        <h1>Privacidad y límites</h1>
        <h2>Una demo con situaciones ficticias</h2>
        <p>
          Ensayo es una demo de portafolio para personas adultas. Practica sin
          compartir nombres, contactos, datos personales ni información
          confidencial. Pega únicamente requisitos públicos de una convocatoria,
          quitando datos de contacto. No se admiten archivos ni CV.
        </p>
        <h2>Qué se envía a la IA</h2>
        <p>
          Gemini recibe la configuración de práctica, el audio de la
          conversación y la transcripción necesaria para generar feedback. La
          aplicación no incorpora tu nombre, correo ni fotografía de Google en
          esos mensajes. Esto no garantiza que tu voz o tus respuestas sean
          anónimas.
        </p>
        <p>
          El nivel gratuito de Gemini puede utilizar el contenido para mejorar
          los productos de Google y contempla revisión humana. Consulta las{" "}
          <a
            href="https://ai.google.dev/gemini-api/terms"
            target="_blank"
            rel="noreferrer"
          >
            condiciones de Gemini
          </a>
          . La demo solo está disponible para uso en regiones admitidas por el
          proveedor.
        </p>
        <h2>Qué guardamos</h2>
        <p>
          Supabase gestiona tu cuenta de Google y almacena la configuración, la
          transcripción textual y el feedback de tus prácticas. No guardamos
          grabaciones de audio. Puedes eliminar cada práctica desde tu
          historial. Eliminarla aquí no elimina automáticamente los datos
          procesados por Google conforme a sus condiciones.
        </p>
        <h2>Disponibilidad y resultados</h2>
        <p>
          La demo tiene un cupo de {PRACTICE_LIMITS.userDaily} prácticas diarias
          por usuario, {PRACTICE_LIMITS.globalDaily} globales al día y{" "}
          {LIVE_DURATION_MINUTES} minutos por conversación. Los contadores se
          reinician a las 00:00 UTC. La disponibilidad también depende de las
          cuotas del proveedor. La retroalimentación puede contener errores y no
          mide tu personalidad ni predice contrataciones.
        </p>
      </main>
    </>
  );
}
