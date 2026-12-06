import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GameShell, GameDialog, GameAssetGate } from "~/games/shared/GameShell";
import { useLazyRef } from "~/hooks/useLazyRef";
import { useLocalBest } from "~/games/shared/useLocalBest";
import { sameSnapshot } from "~/games/shared/snapshot";
import { artwork } from "~/components/ui/ArtworkImage";
import { SoundSwitch } from "~/components/ui/SoundSwitch";
import site from "@content/site.json";
import { useSfx } from "~/hooks/useSfx";
import { advance, createRun, GOAL_SECONDS, jump, type Run } from "./engine";
import { drawStreet } from "./renderer";
import { FilasPause } from "./FilasPause";

const copy = site.cs.games;
const snapshot = (run: Run) => ({
  phase: run.phase,
  elapsed: Math.floor(run.elapsed),
  distance: Math.floor(run.distance),
  countdown: Math.ceil(run.countdown),
  endless: run.endless,
});

export const FilasGame = ({ from }: { from: "home" | "barbers" }) => {
  const soundLabel = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useLazyRef(createRun);
  const sprite = useRef<HTMLImageElement | null>(null);
  const signImage = useRef<HTMLImageElement | null>(null);
  const deckImage = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      signImage.current = image;
      wake.current();
    };
    image.src = artwork("shop").src;
    return () => {
      image.onload = null;
      signImage.current = null;
    };
  }, []);
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      deckImage.current = image;
      wake.current();
    };
    image.src = artwork("filas-deck").src;
    return () => {
      image.onload = null;
      deckImage.current = null;
    };
  }, []);
  const [view, setView] = useState(() => snapshot(run.current));
  const [canvasError, setCanvasError] = useState(false);
  const [asset, setAsset] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const best = useLocalBest(
    "br.filas.distance.v1",
    view.distance,
    view.phase === "crashed" || view.phase === "won",
  );
  const wake = useRef(() => {});
  const play = useSfx();
  const sfx = useRef(play);
  useEffect(() => {
    sfx.current = play;
  }, [play]);

  useEffect(() => {
    let active = true;
    const image = new Image();
    setAsset("loading");
    image.onload = () => {
      if (active) {
        sprite.current = image;
        setAsset("ready");
      }
    };
    image.onerror = () => {
      if (active) setAsset("error");
    };
    image.src = artwork("filas-kickflip").src;
    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [attempt]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) {
      setCanvasError(true);
      return;
    }
    let width = 800;
    let last = 0;
    let lastUi = 0;
    let accumulator = 0;
    let frame = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => {
      if (run.current.phase === "running" || run.current.phase === "countdown") {
        run.current.phase = "paused";
        setView((previous) => {
          const next = snapshot(run.current);
          return sameSnapshot(previous, next) ? previous : next;
        });
      }
      accumulator = 0;
    };
    const resize = new ResizeObserver(() => {
      const bounds = element.getBoundingClientRect();
      const nextWidth = Math.max(440, (bounds.width / bounds.height) * 440);
      if (Math.abs(nextWidth - width) > 1) pause();
      width = nextWidth;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(bounds.width * ratio);
      element.height = Math.round(bounds.height * ratio);
      wake.current();
    });
    resize.observe(element);
    const visibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", pause);
    const tick = (now: number) => {
      frame = 0;
      const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      accumulator += delta;
      const before = run.current.phase;
      while (accumulator >= 1 / 120) {
        advance(run.current, 1 / 120, width);
        accumulator -= 1 / 120;
      }
      if (before !== run.current.phase) {
        if (run.current.phase === "crashed") sfx.current("back");
        if (run.current.phase === "won") sfx.current("confirm");
      }
      ctx.setTransform(element.width / width, 0, 0, element.height / 440, 0, 0);
      drawStreet(
        ctx,
        width,
        run.current,
        sprite.current,
        copy,
        motion.matches,
        signImage.current,
        deckImage.current,
      );
      if (now - lastUi > 100 || before !== run.current.phase) {
        setView((previous) => {
          const next = snapshot(run.current);
          return sameSnapshot(previous, next) ? previous : next;
        });
        lastUi = now;
      }
      if (run.current.phase === "running" || run.current.phase === "countdown")
        frame = requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (!frame) {
        last = 0;
        accumulator = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", pause);
    };
  }, []);
  const publish = () =>
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
  const start = (mode: "new" | "resume" | "endless") => {
    if (asset !== "ready" || canvasError) return;
    if (mode === "new") run.current = createRun();
    if (mode === "endless") run.current.endless = true;
    run.current.phase = "countdown";
    run.current.countdown = 3;
    play("confirm");
    publish();
    canvas.current?.focus();
  };
  const pause = () => {
    if (run.current.phase === "running" || run.current.phase === "countdown") {
      run.current.phase = "paused";
      publish();
    }
  };
  const leap = () => {
    if (jump(run.current)) play("select");
  };
  useEffect(() => wake.current(), [view.phase, asset]);
  const overlay = view.phase !== "running" && view.phase !== "countdown";
  const result = view.phase === "won" || view.phase === "crashed";
  const title =
    view.phase === "won"
      ? copy.wonTitle
      : view.phase === "crashed"
        ? copy.crashedTitle
        : copy.readyTitle;
  const body =
    view.phase === "won"
      ? copy.wonBody
      : view.phase === "crashed"
        ? copy.crashedBody
        : copy.readyBody;
  return (
    <GameShell
      barber="filas"
      from={from}
      title={copy.title}
      subtitle={copy.subtitle}
      eyebrow={copy.eyebrow}
      className=""
      shellClass=""
    >
      <section className="skate-cabinet" aria-label={copy.title}>
        <div className="skate-dashboard">
          <div>
            <span>{copy.distance}</span>
            <strong>
              {String(view.distance).padStart(4, "0")}
              <small> {copy.unit}</small>
            </strong>
          </div>
          <div>
            <span>{view.endless ? copy.endless : copy.time}</span>
            <strong>
              {view.endless
                ? `${Math.floor(view.elapsed)}${copy.secondsUnit}`
                : `${Math.max(0, GOAL_SECONDS - Math.floor(view.elapsed))}${copy.secondsUnit}`}
            </strong>
          </div>
          <div>
            <span>{copy.best}</span>
            <strong>
              {String(best).padStart(4, "0")}
              <small> {copy.unit}</small>
            </strong>
          </div>
        </div>
        <div className="skate-progress" aria-hidden="true">
          <span style={{ width: `${Math.min(100, (view.elapsed / GOAL_SECONDS) * 100)}%` }} />
        </div>
        <div className="skate-stage" data-arrived={view.phase === "won"}>
          <canvas
            ref={canvas}
            className="skate-canvas"
            tabIndex={0}
            aria-label={copy.canvasLabel}
            aria-describedby="skate-controls-hint"
            onPointerDown={(event) => {
              if (event.button === 0) {
                event.currentTarget.focus();
                leap();
              }
            }}
            onKeyDown={(event) => {
              if (event.code === "Space" || event.code === "ArrowUp") {
                event.preventDefault();
                if (!event.repeat) leap();
              }
              if (event.code === "Escape" || event.code === "KeyP") {
                event.preventDefault();
                pause();
              }
            }}
          />
          {view.phase === "countdown" && (
            <div className="skate-countdown" role="status">
              <span>{copy.countdown}</span>
              <strong>{view.countdown || 1}</strong>
            </div>
          )}
          {view.phase === "paused" && (
            <FilasPause
              distance={view.distance}
              elapsed={view.elapsed}
              endless={view.endless}
              onResume={() => start("resume")}
            />
          )}
          {overlay && view.phase !== "paused" && (
            <GameDialog
              title={title}
              body={body}
              eyebrow={result ? copy.score : copy.characterLabel}
            >
              {result && (
                <div className="skate-result">
                  {view.distance}
                  <small> {copy.unit}</small>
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
                  {view.phase === "won" && (
                    <Link className="skate-primary" to="/book" search={{ barber: "filas" }}>
                      {copy.book}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  )}
                  <button
                    className={view.phase === "won" ? "skate-secondary" : "skate-primary"}
                    onClick={() => start(view.phase === "won" ? "endless" : "new")}
                  >
                    {view.phase === "won" ? copy.continue : result ? copy.retry : copy.start}
                    {view.phase !== "won" && <span aria-hidden="true">↗</span>}
                  </button>
                  {view.phase === "won" && (
                    <button className="skate-secondary" onClick={() => start("new")}>
                      {copy.retry}
                    </button>
                  )}
                  {view.phase === "crashed" && (
                    <Link className="skate-secondary" to="/book" search={{ barber: "filas" }}>
                      {copy.book} ↗
                    </Link>
                  )}
                </div>
              </GameAssetGate>
            </GameDialog>
          )}
        </div>
        <div className="skate-control-bar">
          <button
            className="skate-jump"
            disabled={view.phase !== "running"}
            onClick={leap}
            onKeyDown={(event) => {
              if (event.repeat) event.preventDefault();
            }}
          >
            {copy.jump} <span aria-hidden="true">↑</span>
          </button>
          <p id="skate-controls-hint">{copy.jumpHint}</p>
          <button
            className="skate-secondary skate-pause-button"
            aria-label={copy.pause}
            title={copy.pause}
            disabled={view.phase !== "running" && view.phase !== "countdown"}
            onClick={pause}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M5 3h5v18H5zm9 0h5v18h-5z" />
            </svg>
          </button>
          <div className="skate-sound-control">
            <span className="skate-sound-label" id={soundLabel}>
              {copy.sound}
            </span>
            <SoundSwitch labelledBy={soundLabel} />
          </div>
        </div>
      </section>
      <footer className="skate-footer">
        <div>
          <span className="skate-crate-icon" aria-hidden="true">
            ↗
          </span>
          {copy.groundHint}
          <span className="skate-sign-icon" aria-hidden="true">
            →
          </span>
          {copy.airHint}
        </div>
        <p>{copy.localNote}</p>
      </footer>
    </GameShell>
  );
};
