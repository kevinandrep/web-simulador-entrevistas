"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AudioLines,
  Check,
  Mic,
  MicOff,
  Square,
} from "lucide-react";
import { LiveInterview, type Credential } from "@/lib/live";
import { clientRequest, ClientRequestError } from "@/lib/client-request";
import { hasEnoughEvidence } from "@/lib/domain";
import type { Practice, Transcript, Feedback } from "@/lib/domain";
import { FeedbackView } from "./feedback";
import { LIVE_DURATION_MINUTES, PRACTICE_LIMITS } from "@/lib/limits";
export function InterviewRoom({ practice }: { practice: Practice }) {
  const [status, setStatus] = useState<Practice["status"]>(
    practice.status === "live" ? "interrupted" : practice.status,
  );
  const [competencies, setCompetencies] = useState(
    practice.plan?.competencies || [],
  );
  const [feedback, setFeedback] = useState<Feedback | null>(practice.feedback);
  const [transcript, setTranscript] = useState<Transcript>(
    practice.transcript || [],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState("Preparado para escucharte");
  const [remaining, setRemaining] = useState<number>(
    PRACTICE_LIMITS.liveSeconds,
  );
  const [muted, setMuted] = useState(false);
  const [online, setOnline] = useState(true);
  const [pendingSave, setPendingSave] = useState(false);
  const live = useRef<LiveInterview | null>(null);
  const mounted = useRef(true);
  const finishing = useRef(false);
  const deadline = useRef(0);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (status !== "live" && !pendingSave) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status, pendingSave]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      live.current?.stop();
    };
  }, []);
  useEffect(() => {
    if (status !== "live") return;
    const timer = setInterval(
      () =>
        setRemaining(
          Math.max(0, Math.floor((deadline.current - Date.now()) / 1000)),
        ),
      1000,
    );
    return () => clearInterval(timer);
  }, [status]);
  function request<T>(path: string, body?: unknown, method = "POST") {
    return clientRequest<T>(
      `/api/practices/${practice.id}${path}`,
      body,
      method,
    );
  }
  async function finish(items: Transcript, reason?: string) {
    if (!mounted.current || finishing.current) return;
    setStatus("interrupted");
    setConnection("Conversación finalizada · Micrófono apagado");
    setTranscript(items);
    setPendingSave(true);
    setError(reason || "");
    if (navigator.onLine === false) {
      setBusy(false);
      return;
    }
    finishing.current = true;
    setBusy(true);
    try {
      const result = await request<{ feedback: Feedback }>("/finish", {
        transcript: items,
      });
      if (mounted.current) {
        setPendingSave(false);
        setError("");
        setFeedback(result.feedback);
        setStatus("completed");
      }
    } catch (error) {
      if (
        mounted.current &&
        error instanceof ClientRequestError &&
        error.status === 422
      )
        setPendingSave(false);
      if (mounted.current)
        setError(
          (reason ? `${reason} ` : "") +
            (error instanceof Error
              ? error.message
              : "No se pudo generar el feedback."),
        );
    } finally {
      finishing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function start() {
    if (busy) return;
    setBusy(true);
    setError("");
    let issued = false;
    let ended = false;
    const room = new LiveInterview({
      onTranscript: setTranscript,
      onState: setConnection,
      onEnd: (items, reason) => {
        ended = true;
        if (issued) void finish(items, reason);
      },
    });
    live.current = room;
    try {
      await room.requestMicrophone();
      if (!mounted.current) {
        room.stop();
        return;
      }
      if (status === "draft") {
        await request("", { competencies }, "PATCH");
        setStatus("ready");
      }
      if (!mounted.current) {
        room.stop();
        return;
      }
      const credential = await request<Credential>("/live-token");
      issued = true;
      if (!mounted.current) {
        room.stop();
        return;
      }
      await room.connect(credential);
      if (mounted.current && !ended) {
        deadline.current = new Date(credential.expiresAt).getTime();
        setStatus("live");
        setRemaining(
          Math.max(
            0,
            Math.floor(
              (new Date(credential.expiresAt).getTime() - Date.now()) / 1000,
            ),
          ),
        );
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No pudimos iniciar la entrevista.";
      if (issued) room.stop(message);
      else {
        room.stop();
        if (mounted.current) {
          setConnection("Listo para volver a intentarlo · Micrófono apagado");
          setError(message);
        }
      }
    } finally {
      if (mounted.current && (!issued || !ended)) setBusy(false);
    }
  }
  const minutes = `${Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;
  return (
    <>
      <Link className="text-link back-link" href="/dashboard">
        <ArrowLeft size={16} />
        Mis prácticas
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Tu sala de práctica</span>
          <h1>{practice.plan?.title || "Preparación incompleta"}</h1>
          <p>
            Situaciones ficticias · Feedback cualitativo · Hasta{" "}
            {LIVE_DURATION_MINUTES} minutos
          </p>
        </div>
        <span className="pill">
          {status === "completed"
            ? "Práctica completada"
            : status === "live"
              ? "En conversación"
              : "A tu ritmo"}
        </span>
      </div>
      {error && (
        <div className="error-message" role="alert">
          <p>{error}</p>
          <div className="recovery-actions">
            <Link href="/dashboard">Ver mis prácticas</Link>
            <Link href="/example">Explorar el ejemplo sin IA</Link>
          </div>
        </div>
      )}
      {!online && (
        <p className="notice-text" role="status">
          Estás sin conexión. Recupera internet para continuar. Una llamada
          interrumpida no se reconecta automáticamente.
        </p>
      )}
      {pendingSave && !busy && (
        <p className="notice-text" role="status">
          No hemos confirmado que las respuestas estén guardadas. Conserva esta
          pestaña abierta; al recuperar internet pulsa{" "}
          {hasEnoughEvidence(transcript)
            ? "Reintentar feedback"
            : "Guardar transcripción"}
          . Si sales o recargas, las respuestas que no llegaron al servidor se
          perderán.
        </p>
      )}
      {feedback ? (
        <FeedbackView feedback={feedback} />
      ) : (
        <div className="room-layout">
          <section className="room-main">
            <div className="room-meta">
              <span className="status-label" role="status">
                <span className="tiny-dot" />
                {connection}
              </span>
              <span className="room-clock">{minutes}</span>
            </div>
            <div className={`room-orbit ${status === "live" ? "active" : ""}`}>
              <div className="voice-orbit">
                <div className="orbit-one" />
                <div className="orbit-two" />
                <div className="voice-core">
                  <AudioLines size={48} strokeWidth={1.5} />
                </div>
              </div>
            </div>
            <h2>
              {status === "live"
                ? "Tómate tu tiempo."
                : status === "interrupted"
                  ? "La conversación terminó."
                  : "Tu respuesta tiene espacio aquí."}
            </h2>
            <p>
              {status === "live"
                ? "Puedes interrumpir, pedir una aclaración o pensar antes de responder."
                : status === "interrupted"
                  ? "La llamada está cerrada. Puedes guardar las respuestas disponibles o volver a tus prácticas."
                  : "Activa tu micrófono cuando estés listo. Practica sin compartir información personal."}
            </p>
            <div className="room-controls">
              {status === "draft" || status === "ready" ? (
                <button
                  className="button primary"
                  onClick={start}
                  disabled={busy || !online || !practice.plan}
                >
                  <Mic size={18} />
                  {busy ? "Preparando la conexión…" : "Comenzar entrevista"}
                </button>
              ) : status === "live" ? (
                <>
                  <button
                    className={`button outline ${muted ? "muted-button" : ""}`}
                    aria-pressed={muted}
                    onClick={() =>
                      setMuted(live.current?.toggleMute() || false)
                    }
                  >
                    {muted ? <MicOff size={18} /> : <Mic size={18} />}{" "}
                    {muted ? "Activar micrófono" : "Silenciar"}
                  </button>
                  <button
                    className="button stop-button"
                    onClick={() => live.current?.stop()}
                  >
                    <Square size={15} />
                    Finalizar
                  </button>
                </>
              ) : hasEnoughEvidence(transcript) || pendingSave || busy ? (
                <button
                  className="button outline"
                  disabled={busy || !online}
                  onClick={() => void finish(transcript)}
                >
                  {busy
                    ? "Preparando feedback…"
                    : hasEnoughEvidence(transcript)
                      ? "Reintentar feedback"
                      : "Guardar transcripción"}
                </button>
              ) : (
                <Link href="/dashboard" className="button outline">
                  Volver a mis prácticas
                </Link>
              )}
            </div>
            <p className="fine-print">
              El audio se envía a Gemini. Ensayo no guarda grabaciones.
            </p>
          </section>
          <aside className="room-aside">
            <h2>En esta conversación</h2>
            <p>Estos son tus focos de práctica:</p>
            <ul>
              {competencies.map((item, index) => (
                <li key={index}>
                  <Check size={16} />
                  {status === "draft" && !busy ? (
                    <input
                      aria-label={`Competencia ${index + 1}`}
                      maxLength={100}
                      minLength={2}
                      value={item}
                      onChange={(event) =>
                        setCompetencies((previous) =>
                          previous.map((value, position) =>
                            position === index ? event.target.value : value,
                          ),
                        )
                      }
                    />
                  ) : (
                    item
                  )}
                </li>
              ))}
            </ul>
            <div className="aside-note">
              <p>
                Explora un caso ficticio. Explica qué harías, por qué y cómo
                comprobarías el resultado.
              </p>
            </div>
          </aside>
        </div>
      )}
      <details className="transcript-details">
        <summary>
          Ver transcripción{" "}
          {transcript.length ? `(${transcript.length} intervenciones)` : ""}
        </summary>
        {transcript.length ? (
          transcript.map((item, index) => (
            <div className={`transcript-turn ${item.role}`} key={index}>
              <span>
                {item.role === "user" ? "Tu respuesta" : "Entrevistador"}
              </span>
              <p>{item.text}</p>
            </div>
          ))
        ) : (
          <p>
            La transcripción aparecerá cuando comience la conversación. Si
            recargaste durante una llamada, el audio anterior no puede
            recuperarse.
          </p>
        )}
      </details>
    </>
  );
}
