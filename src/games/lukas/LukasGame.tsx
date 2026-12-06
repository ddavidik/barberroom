import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GameShell, GameDialog, GameAssetGate } from "~/games/shared/GameShell";
import { useLazyRef } from "~/hooks/useLazyRef";
import { useLocalBest } from "~/games/shared/useLocalBest";
import { sameSnapshot } from "~/games/shared/snapshot";
import { artwork } from "~/components/ui/ArtworkImage";
import site from "@content/site.json";
import { useSettings } from "~/context/SettingsContext";
import { useSfx } from "~/hooks/useSfx";
import {
  advance,
  cancelCharge,
  CHARGE_TIME,
  goldenActive,
  inBog,
  startCharge,
  begin,
  BIRDS,
  countBirds,
  createRun,
  DURATION,
  pause,
  score,
  setTarget,
  whistle,
  type Run,
} from "./engine";
import { drawMoor, unproject, VIEW_HEIGHT, VIEW_WIDTH } from "./renderer";

const copy = site.cs.lukasGame;
const shared = site.cs.games;
const snapshot = (run: Run) => ({
  phase: run.phase,
  birds: countBirds(run),
  score: score(run),
  remaining: Math.ceil(Math.max(0, DURATION - run.elapsed)),
  countdown: Math.ceil(run.countdown),
  cooldown: run.cooldown > 0,
  charging: run.charging,
  charge: Math.round((run.charge / CHARGE_TIME) * 100),
  golden: goldenActive(run),
  goldCaught: run.golden.caught,
  goldExpired: run.elapsed >= run.golden.at + 12,
  goldSeconds: Math.ceil(Math.max(0, run.golden.at + 12 - run.elapsed)),
  bog: inBog(run.player),
});
const movementKeys = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
]);

export const LukasGame = ({ from }: { from: "home" | "barbers" }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useLazyRef(createRun);
  const keys = useRef(new Set<string>());
  const sprites = useRef<HTMLImageElement[]>([]);
  const audio = useRef<AudioContext | null>(null);
  const whistleGain = useRef<GainNode | null>(null);
  const [view, setView] = useState(() => snapshot(run.current));
  const [asset, setAsset] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const best = useLocalBest(
    "br.lukas.score.v2",
    view.score,
    view.phase === "won" || view.phase === "lost",
  );
  const wake = useRef(() => {});
  const [notice, setNotice] = useState("");
  const [canvasError, setCanvasError] = useState(false);
  const { sound, setSound } = useSettings();
  useEffect(() => {
    if (!sound && whistleGain.current && audio.current)
      whistleGain.current.gain.setValueAtTime(0, audio.current.currentTime);
  }, [sound]);
  const play = useSfx();
  const sfx = useRef(play);
  useEffect(() => {
    sfx.current = play;
  }, [play]);

  useEffect(() => {
    let active = true;
    const images = [artwork("lukas-person").src, artwork("lukas-whistle").src].map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });
    setAsset("loading");
    void Promise.all(images.map((image) => image.decode()))
      .then(() => {
        if (active) {
          sprites.current = images;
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

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) {
      setCanvasError(true);
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let lastUi = 0;
    let accumulator = 0;
    let size = "";
    const stop = () => {
      pause(run.current);
      keys.current.clear();
      accumulator = 0;
      setView((previous) => {
        const next = snapshot(run.current);
        return sameSnapshot(previous, next) ? previous : next;
      });
    };
    const resize = new ResizeObserver(() => {
      const bounds = element.getBoundingClientRect();
      const nextSize = `${Math.round(bounds.width)}:${Math.round(bounds.height)}`;
      if (size && size !== nextSize) stop();
      size = nextSize;
      // Fixed low-resolution drawing buffer preserves the sprite's pixel treatment.
      element.width = VIEW_WIDTH;
      element.height = VIEW_HEIGHT;
      wake.current();
    });
    resize.observe(element);
    const visibility = () => {
      if (document.hidden) stop();
    };
    const release = (event: KeyboardEvent) => keys.current.delete(event.code);
    window.addEventListener("blur", stop);
    window.addEventListener("keyup", release);
    document.addEventListener("visibilitychange", visibility);
    const tick = (now: number) => {
      frame = 0;
      accumulator += last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const before = run.current.phase;
      const held = keys.current;
      const direction = {
        x:
          Number(held.has("KeyD") || held.has("ArrowRight")) -
          Number(held.has("KeyA") || held.has("ArrowLeft")),
        y:
          Number(held.has("KeyS") || held.has("ArrowDown")) -
          Number(held.has("KeyW") || held.has("ArrowUp")),
      };
      while (accumulator >= 1 / 60) {
        advance(run.current, 1 / 60, direction);
        accumulator -= 1 / 60;
      }
      if (before !== run.current.phase) {
        if (run.current.phase === "won") sfx.current("confirm");
        if (run.current.phase === "lost") sfx.current("back");
      }
      drawMoor(
        ctx,
        run.current,
        sprites.current[0] ?? null,
        sprites.current[1] ?? null,
        motion.matches,
        copy,
      );
      if (now - lastUi > 80 || before !== run.current.phase) {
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
      window.removeEventListener("blur", stop);
      window.removeEventListener("keyup", release);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const stop = () => {
    pause(run.current);
    keys.current.clear();
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
  };
  const start = () => {
    if (asset !== "ready" || canvasError) return;
    if (run.current.phase !== "paused") run.current = createRun();
    keys.current.clear();
    begin(run.current);
    setNotice("");
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
    play("confirm");
    canvas.current?.focus({ preventScroll: true });
    canvas.current?.closest("section")?.scrollIntoView({ block: "start" });
  };
  const blow = () => {
    const previousScore = score(run.current);
    const hadGold = run.current.golden.caught;
    const found = whistle(run.current);
    if (found < 0) return;
    const messages = [];
    if (found) messages.push(found > 1 ? `${copy.combo} ×${found}` : copy.found);
    if (run.current.escaped) messages.push(copy.escaped);
    if (!hadGold && run.current.golden.caught) messages.push(copy.goldCaught);
    const points = score(run.current) - previousScore;
    setNotice(
      messages.length ? `${messages.join(" · ")}${points ? ` +${points}` : ""}` : copy.empty,
    );
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
    if (sound) {
      try {
        const ctx = audio.current ?? new AudioContext();
        audio.current = ctx;
        void ctx.resume().catch(() => {});
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        whistleGain.current = gain;
        tone.type = "sine";
        tone.frequency.setValueAtTime(1600, ctx.currentTime);
        tone.frequency.linearRampToValueAtTime(2100, ctx.currentTime + 0.13);
        tone.frequency.linearRampToValueAtTime(1750, ctx.currentTime + 0.32);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.025);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.36);
        tone.connect(gain);
        gain.connect(ctx.destination);
        tone.start();
        tone.stop(ctx.currentTime + 0.37);
        tone.onended = () => {
          tone.disconnect();
          gain.disconnect();
          if (whistleGain.current === gain) whistleGain.current = null;
        };
      } catch {}
    }
  };
  const charge = () => {
    startCharge(run.current);
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
  };
  const cancel = () => {
    cancelCharge(run.current);
    setView((previous) => {
      const next = snapshot(run.current);
      return sameSnapshot(previous, next) ? previous : next;
    });
  };
  const result = view.phase === "won" || view.phase === "lost";
  useEffect(() => wake.current(), [view.phase, asset]);
  const overlay = view.phase !== "running" && view.phase !== "countdown";
  const title =
    view.phase === "won"
      ? copy.wonTitle
      : view.phase === "lost"
        ? copy.lostTitle
        : view.phase === "paused"
          ? copy.pausedTitle
          : copy.readyTitle;
  const body =
    view.phase === "won"
      ? copy.wonBody
      : view.phase === "lost"
        ? copy.lostBody
        : view.phase === "paused"
          ? copy.pausedBody
          : copy.readyBody;
  return (
    <GameShell
      barber="lukas"
      from={from}
      title={copy.title}
      subtitle={copy.subtitle}
      eyebrow={copy.eyebrow}
      className="moor-page"
      shellClass="moor-shell"
    >
      <section className="skate-cabinet" aria-label={copy.title}>
        <div className="skate-dashboard">
          <div>
            <span>{copy.birds}</span>
            <strong>
              {view.birds}
              <small> / {BIRDS}</small>
            </strong>
          </div>
          <div>
            <span>{copy.time}</span>
            <strong data-urgent={view.remaining <= 10}>
              {view.remaining}
              <small> {shared.secondsUnit}</small>
            </strong>
          </div>
          <div>
            <span>{shared.best}</span>
            <strong>
              {best}
              <small> {copy.points}</small>
            </strong>
          </div>
        </div>
        <div className="moor-live-score">
          <span>
            {copy.currentScore} <strong>{view.score}</strong>
          </span>
          <span>
            {view.goldCaught
              ? copy.goldCaught
              : view.golden
                ? `${copy.goldActive} ${view.goldSeconds}s`
                : view.goldExpired
                  ? copy.goldGone
                  : copy.goldHint}
          </span>
        </div>
        <p className="moor-objective" role="status">
          {view.birds === BIRDS ? copy.returnObjective : copy.findObjective}
        </p>
        <div className="skate-stage moor-stage" data-result={result}>
          <canvas
            ref={canvas}
            className="skate-canvas moor-canvas"
            width={VIEW_WIDTH}
            height={VIEW_HEIGHT}
            tabIndex={0}
            aria-label={copy.canvasLabel}
            aria-describedby="moor-controls-hint"
            onBlur={() => {
              keys.current.clear();
              cancel();
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || run.current.phase !== "running") return;
              event.currentTarget.focus({ preventScroll: true });
              const rect = event.currentTarget.getBoundingClientRect();
              const target = unproject({
                x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
                y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
              });
              setNotice(setTarget(run.current, target) ? "" : copy.blocked);
            }}
            onKeyUp={(event) => {
              if (event.code === "Space") {
                event.preventDefault();
                if (run.current.charging) blow();
              }
            }}
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              if (movementKeys.has(event.code)) {
                event.preventDefault();
                if (run.current.phase === "running") keys.current.add(event.code);
              }
              if (event.code === "Space") {
                event.preventDefault();
                if (!event.repeat) charge();
              }
              if (event.code === "Escape" || event.code === "KeyP") {
                event.preventDefault();
                stop();
              }
            }}
          />
          {view.phase === "countdown" && (
            <div className="skate-countdown" role="status">
              <span>{shared.countdown}</span>
              <strong>{view.countdown || 1}</strong>
            </div>
          )}
          {overlay && (
            <GameDialog title={title} body={body}>
              {result && (
                <div className="skate-result">
                  {view.score}
                  <small> {copy.points}</small>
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
                    {view.phase === "paused" ? shared.resume : result ? copy.retry : copy.start}
                    <span aria-hidden="true">↗</span>
                  </button>
                  {result && (
                    <Link className="skate-secondary" to="/book" search={{ barber: "lukas" }}>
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
            disabled={view.phase !== "running" || view.cooldown}
            aria-label={copy.whistle}
            aria-describedby="moor-charge-hint"
            onPointerDown={(event) => {
              if (event.button !== 0 || !event.isPrimary) return;
              event.preventDefault();
              event.currentTarget.focus({ preventScroll: true });
              event.currentTarget.setPointerCapture(event.pointerId);
              charge();
            }}
            onPointerUp={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              if (run.current.charging) blow();
              event.currentTarget.releasePointerCapture(event.pointerId);
              canvas.current?.focus({ preventScroll: true });
            }}
            onPointerCancel={cancel}
            onLostPointerCapture={() => {
              if (run.current.charging) cancel();
            }}
            onBlur={cancel}
            onKeyDown={(event) => {
              if (event.code === "Space" || event.code === "Enter") {
                event.preventDefault();
                if (!event.repeat) charge();
              }
              if (event.code === "Escape") {
                event.preventDefault();
                stop();
              }
            }}
            onKeyUp={(event) => {
              if (event.code === "Space" || event.code === "Enter") {
                event.preventDefault();
                if (run.current.charging) blow();
              }
            }}
            onClick={(event) => {
              if (event.detail === 0 && !run.current.charging) blow();
            }}
          >
            {view.cooldown ? copy.recover : view.charging ? copy.release : copy.whistle}
            <span aria-hidden="true">◎</span>
          </button>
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
              setSound(!sound);
              if (sound) void audio.current?.suspend();
            }}
          >
            {shared.sound}: {sound ? shared.soundOn : shared.soundOff}
          </button>
          <div className="moor-charge" id="moor-charge-hint">
            <div
              role="progressbar"
              aria-label={copy.charge}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={view.charge}
            >
              <span style={{ width: `${view.charge}%` }} />
            </div>
            <span>
              {view.charging
                ? `${copy.charge} ${view.charge}%`
                : view.bog
                  ? copy.bog
                  : copy.chargeHint}
            </span>
          </div>
          <p id="moor-controls-hint">{copy.controls}</p>
        </div>
        <p className="moor-notice" aria-live="polite">
          {notice || copy.scoreNote}
        </p>
      </section>
      <footer className="skate-footer">
        <p>{copy.localNote}</p>
      </footer>
    </GameShell>
  );
};
