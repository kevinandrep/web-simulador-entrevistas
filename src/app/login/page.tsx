import Link from "next/link";
import { Header } from "@/components/header";
import { GoogleLogin } from "@/components/google-login";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { canonicalLoginRedirect } from "@/lib/app-origin";
import { getOptionalSession } from "@/lib/session";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const requestHeaders = await headers();
  const canonical = canonicalLoginRedirect(
    requestHeaders.get("x-forwarded-host") || requestHeaders.get("host"),
  );
  if (canonical) redirect(canonical);
  if (await getOptionalSession()) redirect("/dashboard");
  return (
    <>
      <Header signedIn={false} />
      <main className="login-layout shell">
        <div className="login-story">
          <span className="eyebrow">Un ensayo antes del gran día</span>
          <h1>
            Más espacio
            <br />
            para encontrar
            <br />
            tu respuesta.
          </h1>
          <p>
            Una conversación breve. Preguntas que se adaptan al puesto. Y un
            siguiente paso claro.
          </p>
          <div className="login-quote">
            “La confianza también se construye practicando.”
            <span>Tu próxima entrevista empieza aquí.</span>
          </div>
        </div>
        <section className="login-card">
          <span className="pill">Tu espacio de práctica</span>
          <h2>
            Vamos a preparar
            <br />
            tu siguiente intento.
          </h2>
          <p>
            Entra para crear y guardar tus entrevistas. Solo necesitas tu cuenta
            de Google.
          </p>
          <GoogleLogin configured={isSupabaseConfigured()} />
          {error && (
            <p role="alert" className="error-message">
              No se completó el acceso. Puedes volver a intentarlo.
            </p>
          )}
          <div className="login-divider">
            <span>¿Prefieres mirar primero?</span>
          </div>
          <Link href="/example" className="text-link">
            Explorar la entrevista de ejemplo
          </Link>
          <p className="fine-print">
            Demo gratuita para mayores de 18 años. Practica con situaciones
            ficticias y revisa la{" "}
            <Link href="/privacy">información de privacidad</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
