import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  FileText,
  MessageCircle,
  Mic,
  MoveUpRight,
  Sparkles,
} from "lucide-react";
import { Header } from "@/components/header";
import { LIVE_DURATION_MINUTES } from "@/lib/limits";
export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="hero shell">
          <div className="hero-copy">
            <div className="availability">
              <span />
              Un espacio para practicar, sin presión
            </div>
            <h1>
              Las buenas respuestas
              <br />
              se{" "}
              <span className="hero-word">
                practican.
                <svg viewBox="0 0 350 20" aria-hidden="true">
                  <path d="M4 12 Q170 -3 345 10 M32 19 Q180 8 315 17" />
                </svg>
              </span>
            </h1>
            <p className="hero-description">
              Ordena tus ideas. Encuentra tu voz. Practica una entrevista con IA
              y llévate una guía concreta para hacerlo mejor.
            </p>
            <div className="hero-actions">
              <Link href="/login" className="button primary">
                Preparar mi entrevista
                <ArrowUpRight size={19} />
              </Link>
              <Link href="/example" className="text-link">
                Explorar un ejemplo
                <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-notes">
              <span>
                <Check size={15} />
                Demo gratuita
              </span>
              <span>
                <Check size={15} />
                Sin subir tu CV
              </span>
              <span>
                <Check size={15} />A tu ritmo
              </span>
            </div>
          </div>
          <div className="hero-stage">
            <div className="floating-label">
              <span className="tiny-dot" />
              Una conversación. Un siguiente paso.
            </div>
            <div className="interview-preview">
              <div className="preview-top">
                <div>
                  <span className="eyebrow">Tu sala de práctica</span>
                  <h2>Entrevista de ejemplo</h2>
                </div>
                <span className="preview-time">
                  {String(LIVE_DURATION_MINUTES).padStart(2, "0")}:00
                </span>
              </div>
              <div className="voice-orbit">
                <div className="orbit-one" />
                <div className="orbit-two" />
                <div className="voice-core">
                  <AudioLines size={43} strokeWidth={1.5} />
                </div>
              </div>
              <div className="preview-caption">
                <span className="listening-dot" />
                El entrevistador tiene una pregunta
              </div>
              <p className="preview-question">
                “Cuéntame cómo abordarías un problema que todavía no sabes
                resolver.”
              </p>
              <div className="preview-wave" aria-hidden="true">
                {Array.from({ length: 41 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      height: `${8 + Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.24)) * 31}px`,
                    }}
                  />
                ))}
              </div>
              <div className="preview-bottom">
                <span>
                  <Mic size={15} />
                  Tu voz tiene espacio aquí
                </span>
                <span className="round-control">
                  <MessageCircle size={18} />
                </span>
              </div>
            </div>
            <div className="insight-note">
              <span className="insight-icon">
                <Sparkles size={19} />
              </span>
              <div>
                <strong>Claridad antes que perfección</strong>
                <span>Feedback que puedes poner en práctica.</span>
              </div>
              <MoveUpRight size={18} />
            </div>
            <span className="stage-decoration" aria-hidden="true">
              ✳
            </span>
          </div>
        </section>
        <section className="method-strip">
          <div className="shell method-inner">
            <p>
              Una práctica pequeña.
              <br />
              <strong>Un paso más de confianza.</strong>
            </p>
            <div>
              <FileText />
              <span>
                Tu convocatoria
                <br />
                <strong>como punto de partida</strong>
              </span>
            </div>
            <div>
              <AudioLines />
              <span>
                Una conversación
                <br />
                <strong>con espacio para pensar</strong>
              </span>
            </div>
            <div>
              <Sparkles />
              <span>
                Feedback cualitativo
                <br />
                <strong>para seguir mejorando</strong>
              </span>
            </div>
          </div>
        </section>
        <section className="how shell" id="como-funciona">
          <div className="section-intro">
            <span className="eyebrow">De la idea a la respuesta</span>
            <h2>
              {LIVE_DURATION_MINUTES} minutos pueden
              <br />
              darte otra perspectiva.
            </h2>
            <p>
              Practica con situaciones ficticias y enfócate en lo que sí puedes
              mejorar: cómo explicas lo que sabes.
            </p>
          </div>
          <div className="steps">
            <article>
              <span>01</span>
              <div>
                <h3>Elige qué quieres practicar</h3>
                <p>
                  Pega los requisitos públicos del puesto y selecciona tus
                  competencias. Tu CV se queda contigo.
                </p>
              </div>
            </article>
            <article>
              <span>02</span>
              <div>
                <h3>Habla, piensa y vuelve a intentarlo</h3>
                <p>
                  Conversa por voz, pide una aclaración o interrumpe. Es una
                  práctica, no un examen.
                </p>
              </div>
            </article>
            <article>
              <span>03</span>
              <div>
                <h3>Llévate algo concreto</h3>
                <p>
                  Revisa ejemplos de tus respuestas y ejercicios para mejorar tu
                  siguiente intento.
                </p>
              </div>
            </article>
          </div>
        </section>
        <section className="bottom-callout shell">
          <div>
            <h2>Tu primera práctica puede empezar mirando.</h2>
            <p>
              Explora una entrevista completa y su feedback. Sin registro ni
              micrófono.
            </p>
          </div>
          <Link href="/example" className="button outline">
            Ver el ejemplo
            <ArrowRight size={18} />
          </Link>
        </section>
      </main>
      <footer className="site-footer shell">
        <Link href="/" className="footer-brand">
          ensayo.
        </Link>
        <p>Hecho para practicar, no para ponerte una nota.</p>
        <Link href="/privacy">Privacidad y límites</Link>
      </footer>
    </>
  );
}
