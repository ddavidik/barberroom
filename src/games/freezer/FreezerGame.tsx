import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GameShell, GameDialog, GameAssetGate } from "~/games/shared/GameShell";
import { useLazyRef } from "~/hooks/useLazyRef";
import { useLocalBest } from "~/games/shared/useLocalBest";
import { sameSnapshot } from "~/games/shared/snapshot";
import { artwork } from "~/components/ui/ArtworkImage";
import site from "@content/site.json";
import { useSettings } from "~/context/SettingsContext";
import {
  accuracy,
  advance,
  createRun,
  DURATION,
  grade,
  hit,
  mood,
  phrase,
  type Lane,
} from "./engine";
import { draw, HEIGHT, WIDTH } from "./renderer";
const copy = site.cs.freezerGame;
const shared = site.cs.games;
export const FreezerGame = ({ from }: { from: "home" | "barbers" }) => {
  const { sound, setSound } = useSettings();
  const run = useLazyRef(createRun);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sprite = useRef<HTMLImageElement | null>(null);
  const audio = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    track?: AudioBuffer;
    worker?: Worker;
    source?: AudioBufferSourceNode;
  } | null>(null);
  const clock = useRef({ origin: 0, offset: 0, countdown: 0, audio: false });
  const snapshot = () => ({ ...run.current, elapsed: Math.round(run.current.elapsed * 10) / 10 });
  const [view, setView] = useState(snapshot);
  const [countdown, setCountdown] = useState(3);
  const [asset, setAsset] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const best = useLocalBest("br.freezer.score.v1", view.points, view.phase === "done");
  const wake = useRef(() => {});
  const [audioError, setAudioError] = useState(false);
  const [canvasError, setCanvasError] = useState(false);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const update = () => {
    const next = snapshot();
    setView((previous) => (sameSnapshot(previous, next) ? previous : next));
  };
  const time = () =>
    clock.current.offset +
    (clock.current.audio && audio.current
      ? audio.current.ctx.currentTime
      : performance.now() / 1000) -
    clock.current.origin;
  const stopSource = () => {
    if (audio.current?.source) {
      try {
        audio.current.source.stop();
      } catch {}
      audio.current.source.disconnect();
      audio.current.source = undefined;
    }
  };
  const playTrack = () => {
    const session = audio.current;
    if (!session?.track || !soundRef.current || run.current.phase !== "running" || session.source)
      return;
    const source = session.ctx.createBufferSource();
    source.buffer = session.track;
    source.connect(session.gain);
    source.start(0, Math.min(DURATION, time()));
    source.onended = () => {
      source.disconnect();
      if (session.source === source) session.source = undefined;
    };
    session.source = source;
  };
  const prepareAudio = () => {
    if (!soundRef.current) return;
    try {
      if (!audio.current) {
        const ctx = new AudioContext();
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        audio.current = { ctx, gain };
      }
      const session = audio.current;
      session.gain.gain.value = 0.75;
      void session.ctx
        .resume()
        .then(() => {
          if (audio.current === session) playTrack();
        })
        .catch(() => setAudioError(true));
      if (session.track || session.worker) return;
      const worker = new Worker(new URL("./audio.worker.ts", import.meta.url), { type: "module" });
      session.worker = worker;
      worker.onmessage = (event: MessageEvent<Float32Array<ArrayBuffer>>) => {
        worker.terminate();
        session.worker = undefined;
        if (audio.current !== session || !soundRef.current) return;
        const buffer = session.ctx.createBuffer(1, event.data.length, session.ctx.sampleRate);
        buffer.copyToChannel(event.data, 0);
        session.track = buffer;
        setAudioError(false);
        playTrack();
      };
      worker.onerror = () => {
        worker.terminate();
        session.worker = undefined;
        if (audio.current === session) setAudioError(true);
      };
      worker.postMessage(session.ctx.sampleRate);
    } catch {
      setAudioError(true);
    }
  };
  const stop = () => {
    if (run.current.phase !== "running" && run.current.phase !== "countdown") return;
    if (run.current.phase === "running") advance(run.current, time());
    if (run.current.elapsed < DURATION) run.current.phase = "paused";
    stopSource();
    update();
  };
  useEffect(() => {
    soundRef.current = sound;
    if (!sound && audio.current?.worker) {
      audio.current.worker.terminate();
      audio.current.worker = undefined;
    }
    if (audio.current)
      audio.current.gain.gain.setTargetAtTime(
        sound ? 0.75 : 0,
        audio.current.ctx.currentTime,
        0.02,
      );
  }, [sound]);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.src = artwork("freezer-person").src;
    setAsset("loading");
    void image
      .decode()
      .then(() => {
        if (active) {
          sprite.current = image;
          setAsset("ready");
        }
      })
      .catch(() => {
        if (active) setAsset("error");
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(
    () => () => {
      stopSource();
      audio.current?.worker?.terminate();
      audio.current?.gain.disconnect();
      void audio.current?.ctx.close().catch(() => {});
      audio.current = null;
    },
    [],
  );

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) {
      setCanvasError(true);
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastUi = 0;
    const tick = (now: number) => {
      frame = 0;
      const current = run.current;
      const before = current.phase;
      if (current.phase === "countdown") {
        const remaining = clock.current.countdown - now / 1000;
        setCountdown(Math.max(1, Math.ceil(remaining)));
        if (remaining <= 0) {
          current.phase = "running";
          clock.current.offset = current.elapsed;
          clock.current.audio = !!audio.current?.track && audio.current.ctx.state === "running";
          clock.current.origin = clock.current.audio ? audio.current!.ctx.currentTime : now / 1000;
          playTrack();
        }
      }
      if (current.phase === "running") {
        if (clock.current.audio && audio.current?.ctx.state !== "running") stop();
        else advance(current, time());
        if (current.elapsed >= DURATION) stopSource();
      }
      draw(ctx, current, sprite.current, motion.matches);
      if (now - lastUi > 50 || before !== current.phase) {
        update();
        lastUi = now;
      }
      if (current.phase === "running" || current.phase === "countdown")
        frame = requestAnimationFrame(tick);
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("blur", stop);
    const resize = () => {
      stop();
      wake.current();
    };
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", stop);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const start = () => {
    if (
      asset !== "ready" ||
      canvasError ||
      run.current.phase === "running" ||
      run.current.phase === "countdown"
    )
      return;
    stopSource();
    if (run.current.phase !== "paused") run.current = createRun();
    prepareAudio();
    run.current.phase = "countdown";
    clock.current.countdown = performance.now() / 1000 + 3;
    setCountdown(3);
    update();
    canvas.current?.focus({ preventScroll: true });
    canvas.current?.scrollIntoView({ block: "start" });
  };
  const strike = (lane: Lane) => {
    hit(run.current, lane, time());
    update();
  };
  const result = view.phase === "done";
  useEffect(() => wake.current(), [view.phase, asset]);
  const overlay = view.phase === "ready" || view.phase === "paused" || result;
  const title = result
    ? copy.grades[grade(view)]
    : view.phase === "paused"
      ? copy.pausedTitle
      : copy.readyTitle;
  return (
    <GameShell
      barber="freezer"
      from={from}
      title={copy.title}
      subtitle={copy.subtitle}
      eyebrow={copy.eyebrow}
      className="beats-page"
      shellClass="beats-shell"
    >
      <section
        className="skate-cabinet"
        aria-label={copy.title}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          const lane =
            event.code === "KeyD" || event.code === "ArrowLeft"
              ? 0
              : event.code === "KeyK" || event.code === "ArrowRight"
                ? 1
                : null;
          if (lane !== null) {
            event.preventDefault();
            if (!event.repeat) strike(lane);
          }
          if (event.code === "Escape" || event.code === "KeyP") {
            event.preventDefault();
            stop();
          }
        }}
      >
        <div className="skate-dashboard">
          <div>
            <span>{copy.score}</span>
            <strong>{view.points}</strong>
          </div>
          <div>
            <span>{copy.combo}</span>
            <strong>
              {view.combo}
              <small> ×</small>
            </strong>
          </div>
          <div>
            <span>{copy.time}</span>
            <strong>
              {Math.ceil(DURATION - view.elapsed)}
              <small> s</small>
            </strong>
          </div>
        </div>
        <div className="beats-phrase">
          <span>{copy.phrases[phrase(view.elapsed)]}</span>
          <span>{copy.tempo}</span>
        </div>
        <div
          className="beats-progress"
          role="progressbar"
          aria-label={copy.progress}
          aria-valuenow={Math.round((view.elapsed / DURATION) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${(view.elapsed / DURATION) * 100}%` }} />
        </div>
        <div className="skate-stage beats-stage" data-result={result}>
          <canvas
            ref={canvas}
            width={WIDTH}
            height={HEIGHT}
            tabIndex={0}
            className="skate-canvas beats-canvas"
            aria-label={copy.canvasLabel}
            aria-describedby="beats-hint"
          />
          <div className="beats-reaction" data-mood={mood(view)} aria-live="polite">
            {copy.ravens[mood(view)]}
          </div>
          {view.phase === "running" && view.feedback && view.elapsed - view.feedbackAt < 0.7 && (
            <div className="beats-judgment" data-hit={view.feedback}>
              {copy.judgments[view.feedback]}
            </div>
          )}
          {view.phase === "countdown" && (
            <div className="skate-countdown" role="status">
              <span>{shared.countdown}</span>
              <strong>{countdown}</strong>
            </div>
          )}
          {overlay && (
            <GameDialog
              title={title}
              body={
                result
                  ? copy.resultBody
                  : view.phase === "paused"
                    ? copy.pausedBody
                    : copy.readyBody
              }
            >
              {result && (
                <div className="beats-results">
                  <strong>
                    {accuracy(view)}%<small>{copy.accuracy}</small>
                  </strong>
                  <strong>
                    {view.bestCombo}×<small>{copy.bestCombo}</small>
                  </strong>
                  <strong>
                    {view.points}
                    <small>{copy.score}</small>
                  </strong>
                </div>
              )}
              <GameAssetGate
                status={asset}
                loading={copy.loading}
                error={copy.loadError}
                canvasError={canvasError ? copy.canvasError : undefined}
                onRetry={() => setAttempt((value) => value + 1)}
              >
                <div className="skate-actions">
                  <button className="skate-primary" onClick={start}>
                    {view.phase === "paused" ? shared.resume : result ? copy.retry : copy.start} ↗
                  </button>
                  {result && (
                    <Link className="skate-secondary" to="/book" search={{ barber: "freezer" }}>
                      {copy.book} ↗
                    </Link>
                  )}
                </div>
              </GameAssetGate>
            </GameDialog>
          )}
        </div>
        <div className="beats-pads">
          {([0, 1] as const).map((lane) => (
            <button
              key={lane}
              className="beats-pad"
              data-lane={lane}
              data-active={view.elapsed - view.flashes[lane] < 0.14}
              disabled={view.phase !== "running"}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.focus({ preventScroll: true });
                strike(lane);
              }}
              onKeyDown={(event) => {
                if (event.code === "Space" || event.code === "Enter") {
                  event.preventDefault();
                  if (!event.repeat) strike(lane);
                }
              }}
              onKeyUp={(event) => {
                if (event.code === "Space" || event.code === "Enter") event.preventDefault();
              }}
              onClick={(event) => {
                if (event.detail === 0) strike(lane);
              }}
            >
              <span>{copy.pads[lane]}</span>
              <small>{copy.keys[lane]}</small>
            </button>
          ))}
        </div>
        <div className="skate-control-bar">
          <button
            className="skate-secondary"
            disabled={view.phase !== "running" && view.phase !== "countdown"}
            onClick={stop}
          >
            {shared.pause} Ⅱ
          </button>
          <button
            className="skate-secondary"
            aria-pressed={sound}
            onClick={() => {
              const next = !sound;
              soundRef.current = next;
              setSound(next);
              if (next) prepareAudio();
            }}
          >
            {shared.sound}: {sound ? shared.soundOn : shared.soundOff}
          </button>
          <span className="beats-best">
            {shared.best}: {best}
          </span>
          <p id="beats-hint">{copy.controls}</p>
        </div>
        {(!sound || audioError) && (
          <p className="beats-audio-note" role="status">
            {audioError ? copy.audioError : copy.muted}
          </p>
        )}
      </section>
      <footer className="skate-footer">
        <p>{copy.localNote}</p>
        <p>{copy.trackNote}</p>
      </footer>
    </GameShell>
  );
};
