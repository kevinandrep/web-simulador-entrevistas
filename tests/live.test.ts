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
  }
  vi.stubGlobal("window", { AudioWorkletNode: WorkletMock });
  vi.stubGlobal("navigator", {
    mediaDevices: { getUserMedia: vi.fn(async () => stream) },
  });
  vi.stubGlobal("AudioContext", AudioContextMock);
  vi.stubGlobal("AudioWorkletNode", WorkletMock);
  vi.stubGlobal("WebSocket", SocketMock);
  return { stop };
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
    await interview.connect({
      token: "fictional-token",
      model: "fictional-model",
      config: {},
      expiresAt: new Date(Date.now() + expirySeconds * 1000).toISOString(),
    });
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
});
