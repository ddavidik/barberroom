import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "~/context/SettingsContext";
import { useSfx } from "~/hooks/useSfx";
import site from "@content/site.json";

const opts = site.cs.booking.options;

export const OptionsMenu = () => {
  const { sound, setSound } = useSettings();
  const play = useSfx();
  const [open, setOpen] = useState(false);
  const gearRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Esc closes and returns focus to the gear
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        gearRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Click outside the gear or menu closes it
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!gearRef.current?.contains(t) && !menuRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const toggle = () => {
    play(open ? "back" : "select");
    setOpen((o) => !o);
  };

  return (
    <div className="settings-menu">
      <button
        ref={gearRef}
        type="button"
        onClick={toggle}
        aria-label={opts.label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center justify-center w-11 h-11 cursor-pointer border-2 border-[rgba(255,247,0,0.5)] bg-[rgba(17,19,24,0.7)] text-(--neon-yellow) shadow-[0_0_12px_rgba(255,34,0,0.3)] backdrop-blur-[4px] transition-transform duration-200 hover:scale-105 ${open ? "rotate-45" : "hover:rotate-45"}`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={opts.label}
          onKeyDown={(e) => {
            // Simple focus cycle within the menu
            if (e.key !== "Tab") return;
            const items = Array.from(
              menuRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [],
            );
            const first = items[0];
            const last = items[items.length - 1];
            if (!first || !last) return;
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }}
          className="absolute right-0 top-12 w-56 flex flex-col gap-1 p-3 border-2 border-[rgba(255,247,0,0.5)] bg-[rgba(17,19,24,0.95)] shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_16px_rgba(255,34,0,0.3)] backdrop-blur-[6px]"
        >
          <p className="mb-1 font-bold uppercase font-graffiti text-(--accent-yellow) text-[0.7rem] tracking-[0.15em]">
            {opts.label}
          </p>

          {/* Language row — EN is a stub until real i18n lands */}
          <div role="group" aria-label={opts.language} className="flex flex-col gap-0.5">
            <span className="font-[system-ui,sans-serif] text-[0.72rem] tracking-[0.1em] uppercase text-(--text-on-card-muted)">
              {opts.language}
            </span>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={true}
              onClick={() => play("select")}
              autoFocus
              className="flex items-center justify-between border-none bg-[rgba(255,247,0,0.08)] px-2 py-1.5 text-left font-[system-ui,sans-serif] text-[0.85rem] text-(--neon-yellow) cursor-pointer"
            >
              {opts.cs}
              <Check />
            </button>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={false}
              disabled
              className="flex items-center justify-between border-none bg-none px-2 py-1.5 text-left font-[system-ui,sans-serif] text-[0.85rem] text-(--text-on-card-muted) cursor-not-allowed"
            >
              {opts.en}
              <span className="border border-[rgba(255,34,0,0.5)] bg-[rgba(255,34,0,0.12)] px-1.5 py-0.5 text-[0.6rem] tracking-[0.1em] uppercase text-(--text-on-card)">
                {opts.enComingSoon}
              </span>
            </button>
          </div>

          {/* Sound row */}
          <div role="group" aria-label={opts.sound} className="flex flex-col gap-0.5 mt-1">
            <span className="font-[system-ui,sans-serif] text-[0.72rem] tracking-[0.1em] uppercase text-(--text-on-card-muted)">
              {opts.sound}
            </span>
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={sound}
              onClick={() => {
                setSound(!sound);
                play(sound ? "back" : "select", true);
              }}
              className={clsx(
                "flex items-center justify-between cursor-pointer border-none px-2 py-1.5 text-left font-[system-ui,sans-serif] text-[0.85rem]",
                sound
                  ? "bg-[rgba(255,247,0,0.08)] text-(--neon-yellow)"
                  : "bg-none text-(--text-on-card)",
              )}
            >
              {sound ? opts.on : opts.off}
              {/* Switch track */}
              <span
                className={clsx(
                  "relative inline-block w-8 h-4 border border-[rgba(255,247,0,0.4)]",
                  sound ? "bg-[rgba(255,247,0,0.35)]" : "bg-[rgba(255,255,255,0.15)]",
                )}
                aria-hidden="true"
              >
                <span
                  className={clsx(
                    "absolute top-0 w-3.5 h-3 transition-all duration-200",
                    sound
                      ? "left-[calc(100%-0.875rem)] bg-(--neon-yellow) shadow-[0_0_8px_var(--neon-glow)]"
                      : "left-0 bg-(--text-muted)",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Check = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
