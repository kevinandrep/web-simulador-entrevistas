import Link from "next/link";
import { ArrowRight, AudioLines, BookOpen, Plus } from "lucide-react";
import { Header } from "@/components/header";
import { requireSession } from "@/lib/session";
import { DeletePractice } from "@/components/practice-actions";
import type { Practice } from "@/lib/domain";
import { LIVE_DURATION_MINUTES, PRACTICE_LIMITS } from "@/lib/limits";
const statuses: Record<string, string> = {
  draft: "Por revisar",
  ready: "Lista para comenzar",
  live: "Iniciada",
  completed: "Con feedback",
  interrupted: "Interrumpida",
};
export default async function Dashboard() {
  const { db } = await requireSession();
  const { data, error } = await db
    .from("practices")
    .select("id,plan,status,created_at,feedback_status")
    .order("created_at", { ascending: false })
    .limit(30);
  const practices = (data || []) as Pick<
    Practice,
    "id" | "plan" | "status" | "created_at" | "feedback_status"
  >[];
  return (
    <>
      <Header signedIn />
      <main className="workspace shell">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Tu espacio de práctica</span>
            <h1>Cada intento cuenta.</h1>
            <p>Retoma una entrevista o prepara una nueva conversación.</p>
          </div>
          <Link href="/dashboard/new" className="button primary">
            <Plus size={18} />
            Nueva práctica
          </Link>
        </div>
        <div className="dashboard-info">
          <AudioLines />
          <div>
            <strong>
              Una conversación de hasta {LIVE_DURATION_MINUTES} minutos
            </strong>
            <p>
              {PRACTICE_LIMITS.userDaily} prácticas diarias por persona ·{" "}
              {PRACTICE_LIMITS.globalDaily} globales · Reinicio a las 00:00 UTC
            </p>
          </div>
          <Link href="/example">
            Ver un ejemplo
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="section-row">
          <h2>Tus prácticas</h2>
          <form method="POST" action="/auth/signout">
            <button className="text-link" type="submit">
              Cerrar sesión
            </button>
          </form>
        </div>
        {error && (
          <p className="error-message">
            No pudimos cargar el historial. Comprueba que la migración de la
            base de datos esté aplicada.
          </p>
        )}
        {!practices.length ? (
          <div className="empty-state">
            <BookOpen size={32} />
            <h2>Aquí empieza tu siguiente intento.</h2>
            <p>
              Todavía no tienes prácticas guardadas. Puedes explorar un ejemplo
              o crear la tuya.
            </p>
            <Link href="/dashboard/new" className="button outline">
              Preparar una entrevista
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="practice-list">
            {practices.map((item) => (
              <article key={item.id}>
                <div className="practice-icon">
                  <AudioLines size={23} />
                </div>
                <div>
                  <h3>
                    <Link href={`/practice/${item.id}`}>
                      {item.plan?.title || "Preparación incompleta"}
                    </Link>
                  </h3>
                  <p>
                    {new Date(item.created_at).toLocaleDateString("es", {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    })}{" "}
                    · {statuses[item.status]}
                  </p>
                </div>
                <Link className="text-link" href={`/practice/${item.id}`}>
                  Abrir
                  <ArrowRight size={16} />
                </Link>
                <DeletePractice id={item.id} />
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
