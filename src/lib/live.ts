import type { Transcript } from "./domain";
import { LIVE_DURATION_MS } from "./limits";
import { microphoneError } from "./media-errors";

export type Credential = {
  token: string;
  expiresAt: string;
  model: string;
  config: Record<string, unknown>;
};
type Handlers = {
  onTranscript: (value: Transcript) => void;
  onState: (state: string) => void;
  onEnd: (transcript: Transcript, error?: string) => void;
};

/** Owns browser media resources. Audio never passes through the application server. */
export class LiveInterview {
  private socket?: WebSocket;
  private stream?: MediaStream;
  private input?: AudioContext;
  private output?: AudioContext;
  private worklet?: AudioWorkletNode;
  private sources = new Set<AudioBufferSourceNode>();
  private nextPlay = 0;
  private transcript: Transcript = [];
  private timer?: ReturnType<typeof setTimeout>;
  private setupTimer?: ReturnType<typeof setTimeout>;
  private resolveReady?: () => void;
  private rejectReady?: (error: Error) => void;
  private offline = () =>
    this.stop(
      "Se perdió la conexión. La llamada terminó; recupera internet para guardar las respuestas disponibles sin cerrar esta pestaña.",
    );
  private ended = false;
  private muted = false;
  private started = false;
  constructor(private handlers: Handlers) {}

  async requestMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode)
      throw new Error(
        "Este navegador no admite la entrevista de voz. Usa Chrome o Edge actualizado con HTTPS o localhost.",
      );
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch (error) {
      throw new Error(microphoneError(error));
    }
    if (this.ended) this.stream.getTracks().forEach((track) => track.stop());
  }
  async connect(credential: Credential) {
    const stream = this.stream;
    if (!stream || this.ended)
      throw new Error("El micrófono no está disponible.");
    this.handlers.onState("Conectando con el entrevistador…");
    return new Promise<void>((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
      window.addEventListener("offline", this.offline);
      if (navigator.onLine === false) {
        this.offline();
        return;
      }
      const remaining = Math.min(
        LIVE_DURATION_MS,
        new Date(credential.expiresAt).getTime() - Date.now(),
      );
      if (!Number.isFinite(remaining) || remaining <= 0) {
        this.stop(
          "La conexión de esta práctica ya caducó. Vuelve a tus prácticas para continuar.",
        );
        return;
      }
      this.timer = setTimeout(() => this.stop(), remaining);
      this.setupTimer = setTimeout(
        () =>
          this.stop(
            "El entrevistador no respondió a tiempo. La llamada se cerró y el micrófono está apagado. Vuelve a tus prácticas; la conexión de esta práctica no se puede reutilizar.",
          ),
        20000,
      );
      void this.open(credential, stream).catch(() =>
        this.stop(
          "No pudimos iniciar el audio. Comprueba la conexión y usa un navegador actualizado con permisos de micrófono y sonido.",
        ),
      );
    });
  }
  private async open(credential: Credential, stream: MediaStream) {
    this.input = new AudioContext({ sampleRate: 16000 });
    this.output = new AudioContext({ sampleRate: 24000 });
    await Promise.all([this.input.resume(), this.output.resume()]);
    await this.input.audioWorklet.addModule("/audio/pcm-processor.js");
    if (this.ended) return;
    this.worklet = new AudioWorkletNode(this.input, "pcm-recorder");
    this.input.createMediaStreamSource(stream).connect(this.worklet);
    this.worklet.connect(this.input.destination);
    this.socket = new WebSocket(
      `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(credential.token)}`,
    );
    this.socket.onopen = () => {
      const { systemInstruction, ...config } = credential.config;
      this.send({
        setup: {
          model: `models/${credential.model}`,
          generationConfig: { responseModalities: config.responseModalities },
          systemInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      });
    };
    this.socket.onmessage = (event) => {
      void this.message(event.data);
    };
    this.socket.onerror = () =>
      this.stop("No se pudo establecer la conexión de voz.");
    this.socket.onclose = () => {
      if (!this.ended)
        this.stop(
          "La conexión se interrumpió. La llamada se cerró; intentaremos guardar las respuestas disponibles.",
        );
    };
    this.worklet.port.onmessage = (event) => {
      if (
        !this.started ||
        this.muted ||
        this.socket?.readyState !== WebSocket.OPEN
      )
        return;
      const pcm = new Int16Array(event.data as ArrayBuffer);
      const bytes = new Uint8Array(pcm.buffer);
      let binary = "";
      for (const value of bytes) binary += String.fromCharCode(value);
      this.send({
        realtimeInput: {
          audio: { data: btoa(binary), mimeType: "audio/pcm;rate=16000" },
        },
      });
    };
  }
  private send(value: unknown) {
    if (this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify(value));
  }
  private append(role: "user" | "interviewer", text?: string) {
    if (
      !text ||
      this.transcript.reduce((sum, item) => sum + item.text.length, 0) +
        text.length >
        28000
    )
      return;
    const last = this.transcript.at(-1);
    if (last?.role === role && last.text.length + text.length < 5900)
      last.text += text;
    else if (this.transcript.length < 95) this.transcript.push({ role, text });
    this.handlers.onTranscript(this.transcript.map((item) => ({ ...item })));
  }
  private async message(raw: string | Blob) {
    try {
      if (this.ended) return;
      const data = JSON.parse(typeof raw === "string" ? raw : await raw.text());
      if (this.ended) return;
      if (data.error) {
        this.stop(
          "El proveedor no pudo iniciar la sesión. Comprueba el modelo y la cuota gratuita.",
        );
        return;
      }
      if (data.setupComplete) {
        clearTimeout(this.setupTimer);
        this.started = true;
        this.resolveReady?.();
        this.resolveReady = undefined;
        this.rejectReady = undefined;
        this.handlers.onState("Escuchando");
        this.send({
          clientContent: {
            turns: [
              {
                role: "user",
                parts: [
                  {
                    text: "Comienza la entrevista ficticia con tu primera pregunta.",
                  },
                ],
              },
            ],
            turnComplete: true,
          },
        });
      }
      const content = data.serverContent;
      if (!content) return;
      if (content.interrupted) {
        this.clearAudio();
        this.handlers.onState("Escuchando");
      }
      this.append("user", content.inputTranscription?.text);
      this.append("interviewer", content.outputTranscription?.text);
      for (const part of content.modelTurn?.parts || []) {
        if (
          part.inlineData?.data &&
          part.inlineData.mimeType?.startsWith("audio/pcm")
        ) {
          this.handlers.onState("Entrevistador hablando");
          this.play(
            part.inlineData.data,
            Number(part.inlineData.mimeType.match(/rate=(\d+)/)?.[1] || 24000),
          );
        }
      }
      if (content.turnComplete) this.handlers.onState("Escuchando");
    } catch {
      this.stop("Se recibió una respuesta de voz no válida.");
    }
  }
  private play(data: string, sampleRate: number) {
    const context = this.output;
    if (!context || this.ended) return;
    const binary = atob(data);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    if (bytes.byteLength % 2) return;
    const pcm = new Int16Array(bytes.buffer);
    const audio = context.createBuffer(1, pcm.length, sampleRate);
    const channel = audio.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
    const source = context.createBufferSource();
    source.buffer = audio;
    source.connect(context.destination);
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
    };
    this.nextPlay = Math.max(context.currentTime, this.nextPlay);
    source.start(this.nextPlay);
    this.nextPlay += audio.duration;
  }
  private clearAudio() {
    this.sources.forEach((source) => {
      try {
        source.stop();
      } catch {
        /* Already stopped. */
      }
    });
    this.sources.clear();
    this.nextPlay = 0;
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
  stop(error?: string) {
    if (this.ended) return;
    this.ended = true;
    clearTimeout(this.timer);
    clearTimeout(this.setupTimer);
    window.removeEventListener("offline", this.offline);
    this.clearAudio();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.worklet?.disconnect();
    this.socket?.close();
    if (this.input?.state !== "closed") void this.input?.close();
    if (this.output?.state !== "closed") void this.output?.close();
    this.rejectReady?.(
      new Error(error || "La conexión terminó antes de comenzar."),
    );
    this.resolveReady = undefined;
    this.rejectReady = undefined;
    this.handlers.onEnd(
      this.transcript.map((item) => ({ ...item })),
      error,
    );
  }
}
