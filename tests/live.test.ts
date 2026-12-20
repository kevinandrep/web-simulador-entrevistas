import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveInterview } from "../src/lib/live";

function browserEnvironment() {
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] };
  class AudioContextMock {
    state = "running";
    destination = {};
    audioWorklet = { addModule: vi.fn(async () => undefined) };
    resume = vi.fn(async () => undefined);
    close = vi.fn(async () => {
      this.state = "closed";
    });
    createMediaStreamSource = () => ({ connect: vi.fn() });
  }
  class WorkletMock {
    port = { onmessage: null };
    connect = vi.fn();
    disconnect = vi.fn();
  }
  class SocketMock {
    static OPEN = 1;
    readyState = 1;
    send = vi.fn();
    close = vi.fn();
    onmessage?: (event: { data: string }) => void;
    constructor() {
      socket = this;
    }
  }
  let socket: SocketMock | undefined;
  const events = new EventTarget();
  vi.stubGlobal("window", {
    AudioWorkletNode: WorkletMock,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  });
  vi.stubGlobal("navigator", {
    mediaDevices: { getUserMedia: vi.fn(async () => stream) },
  });
  vi.stubGlobal("AudioContext", AudioContextMock);
  vi.stubGlobal("AudioWorkletNode", WorkletMock);
  vi.stubGlobal("WebSocket", SocketMock);
  return { stop, events, socket: () => socket };
}

describe("Live interview time limits", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function connect(expirySeconds: number) {
    const browser = browserEnvironment();
    const onEnd = vi.fn();
    const interview = new LiveInterview({
      onEnd,
      onState: vi.fn(),
      onTranscript: vi.fn(),
    });
    await interview.requestMicrophone();
    const connection = interview.connect({
      token: "fictional-token",
      model: "fictional-model",
      config: {},
      expiresAt: new Date(Date.now() + expirySeconds * 1000).toISOString(),
    });
    await vi.advanceTimersByTimeAsync(0);
    browser
      .socket()
      ?.onmessage?.({ data: JSON.stringify({ setupComplete: {} }) });
    await connection;
    return { interview, onEnd, ...browser };
  }

  it("allows five minutes and then stops the microphone exactly once", async () => {
    const { interview, onEnd, stop } = await connect(300);
    vi.advanceTimersByTime(180000);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(119999);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
    interview.stop();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("honors a provider token that expires before five minutes", async () => {
    const { onEnd } = await connect(30);
    vi.advanceTimersByTime(30000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("caps the browser session at five minutes even with a longer credential", async () => {
    const { onEnd } = await connect(600);
    vi.advanceTimersByTime(300000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("ends on network loss, releases the microphone and never reconnects", async () => {
    const { events, onEnd, stop, socket } = await connect(300);
    socket()?.onmessage?.({
      data: JSON.stringify({
        serverContent: {
          inputTranscription: {
            text: "Resolvería el caso ficticio comprobando cada resultado.",
          },
        },
      }),
    });
    events.dispatchEvent(new Event("offline"));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd.mock.calls[0][1]).toContain("recupera internet");
    expect(onEnd.mock.calls[0][0]).toEqual([
      {
        role: "user",
        text: "Resolvería el caso ficticio comprobando cada resultado.",
      },
    ]);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(socket()?.close).toHaveBeenCalledTimes(1);
    events.dispatchEvent(new Event("online"));
    vi.advanceTimersByTime(300000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("stops a stalled setup after twenty seconds instead of hanging", async () => {
    const browser = browserEnvironment();
    const onEnd = vi.fn();
    const interview = new LiveInterview({
      onEnd,
      onState: vi.fn(),
      onTranscript: vi.fn(),
    });
    await interview.requestMicrophone();
    const connection = interview.connect({
      token: "fictional-token",
      model: "fictional-model",
      config: {},
      expiresAt: new Date(Date.now() + 300000).toISOString(),
    });
    const rejected = expect(connection).rejects.toThrow(
      "no respondió a tiempo",
    );
    await vi.advanceTimersByTimeAsync(20000);
    await rejected;
    expect(browser.stop).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["NotAllowedError", "permisos del sitio"],
    ["NotFoundError", "No encontramos un micrófono"],
    ["NotReadableError", "Cierra otras aplicaciones"],
  ])(
    "explains microphone error %s without opening a voice connection",
    async (name, message) => {
      const browser = browserEnvironment();
      vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(
        new DOMException("Microphone unavailable", name),
      );
      const interview = new LiveInterview({
        onEnd: vi.fn(),
        onState: vi.fn(),
        onTranscript: vi.fn(),
      });
      await expect(interview.requestMicrophone()).rejects.toThrow(message);
      expect(browser.socket()).toBeUndefined();
    },
  );

  it("releases a microphone granted after the user has already left", async () => {
    const browser = browserEnvironment();
    const interview = new LiveInterview({
      onEnd: vi.fn(),
      onState: vi.fn(),
      onTranscript: vi.fn(),
    });
    const pending = interview.requestMicrophone();
    interview.stop();
    await pending;
    expect(browser.stop).toHaveBeenCalledTimes(1);
    expect(browser.socket()).toBeUndefined();
  });
});
