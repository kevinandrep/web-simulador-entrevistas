"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { clientRequest } from "@/lib/client-request";
import {
  ArrowRight,
  Check,
  FileText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { scenarios } from "@/lib/examples";
import { LIVE_DURATION_MINUTES } from "@/lib/limits";
const choices = [
  "Comunicación",
  "Trabajo en equipo",
  "Resolución de problemas",
  "Organización",
  "React",
  "TypeScript",
  "SQL",
  "Atención al cliente",
  "Negociación",
  "Escucha activa",
  "Liderazgo",
  "Análisis de datos",
];
export function PracticeForm() {
  const router = useRouter();
  const [jobText, setJob] = useState("");
  const [skills, setSkills] = useState<string[]>(["Comunicación"]);
  const [custom, setCustom] = useState("");
  const [level, setLevel] = useState("basic");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function toggle(skill: string) {
    setSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((s) => s !== skill)
        : prev.length < 8
          ? [...prev, skill]
          : prev,
    );
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await clientRequest<{ id: string }>("/api/practices", {
        jobText,
        skills,
        level,
        consent,
      });
      router.push(`/practice/${data.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo preparar la entrevista.",
      );
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="prepare-layout" aria-busy={busy}>
      <div className="form-sections">
        <section className="form-section">
          <div className="form-section-title">
            <span className="step-dot">1</span>
            <div>
              <h2>¿Para qué puesto quieres practicar?</h2>
              <p>
                Pega funciones y requisitos públicos, sin datos de contacto.
              </p>
            </div>
          </div>
          <label htmlFor="job">Detalles de la convocatoria</label>
          <textarea
            id="job"
            rows={8}
            minLength={40}
            maxLength={6000}
            required
            value={jobText}
            onChange={(event) => setJob(event.target.value)}
            placeholder="Por ejemplo: buscamos un asistente administrativo que organice documentos, coordine agendas y…"
          />
          <div className="input-foot">
            <span>Solo texto. Tu CV se queda contigo.</span>
            <span>{jobText.length}/6000</span>
          </div>
          <div className="scenario-buttons">
            <span>O comienza con un caso ficticio:</span>
            {scenarios.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setJob(item.description);
                  setSkills(item.skills);
                }}
              >
                <FileText size={14} />
                {item.name}
              </button>
            ))}
          </div>
        </section>
        <section className="form-section">
          <div className="form-section-title">
            <span className="step-dot">2</span>
            <div>
              <h2>Elige tus focos de práctica</h2>
              <p>
                Selecciona hasta ocho. La entrevista profundizará en un máximo
                de tres.
              </p>
            </div>
          </div>
          <div className="skill-grid">
            {[...new Set([...choices, ...skills])].map((skill) => (
              <button
                type="button"
                className={`skill ${skills.includes(skill) ? "selected" : ""}`}
                aria-pressed={skills.includes(skill)}
                key={skill}
                onClick={() => toggle(skill)}
              >
                {skills.includes(skill) && <Check size={14} />} {skill}
              </button>
            ))}
          </div>
          <div className="custom-skill">
            <input
              aria-label="Otra competencia"
              value={custom}
              maxLength={60}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Otra competencia de tu profesión"
            />
            <button
              type="button"
              className="button outline small"
              disabled={custom.trim().length < 2 || skills.length >= 8}
              onClick={() => {
                setSkills((prev) => [...new Set([...prev, custom.trim()])]);
                setCustom("");
              }}
            >
              Añadir
            </button>
          </div>
          <label htmlFor="level">Dificultad de la práctica</label>
          <select
            id="level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="basic">
              Básico — ordenar mis primeras respuestas
            </option>
            <option value="intermediate">
              Intermedio — profundizar con ejemplos
            </option>
            <option value="advanced">
              Avanzado — justificar decisiones y alternativas
            </option>
          </select>
        </section>
        <section className="form-section">
          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
            />
            <span>
              Soy mayor de 18 años, estoy en una región admitida por Gemini y
              practicaré con situaciones ficticias, sin datos personales ni
              confidenciales. Entiendo que Gemini procesará el audio y el texto
              bajo las condiciones de su nivel gratuito.
            </span>
          </label>
          {error && (
            <div role="alert" className="error-message">
              <p>{error}</p>
              <div className="recovery-actions">
                <Link href="/dashboard">Ver mis prácticas</Link>
                <Link href="/example">Explorar el ejemplo sin IA</Link>
              </div>
            </div>
          )}
          <button
            className="button primary"
            disabled={busy || !skills.length || !consent}
          >
            {busy ? "Preparando tus preguntas…" : "Preparar mi entrevista"}
            {!busy && <ArrowRight size={18} />}
          </button>
          <p className="fine-print">
            La preparación consume el cupo diario, incluso si luego cierras la
            práctica.
          </p>
        </section>
      </div>
      <aside className="prepare-aside">
        <div className="aside-symbol">
          <Sparkles size={30} />
        </div>
        <h3>
          Una práctica breve.
          <br />
          Un foco claro.
        </h3>
        <p>
          En {LIVE_DURATION_MINUTES} minutos no necesitas contarlo todo.
          Concéntrate en explicar cómo piensas y cómo abordarías la situación.
        </p>
        <ul>
          <li>
            <Check size={16} />
            Preguntas según la convocatoria
          </li>
          <li>
            <Check size={16} />
            Conversación por voz
          </li>
          <li>
            <Check size={16} />
            Ejercicios para mejorar
          </li>
        </ul>
        <div className="aside-note">
          <ShieldCheck size={20} />
          <p>
            Evita nombres de personas, contactos e información interna. Usa
            ejemplos ficticios.
          </p>
        </div>
      </aside>
    </form>
  );
}
