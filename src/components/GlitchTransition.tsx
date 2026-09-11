import type { CSSProperties } from "react";

type Props = {
  /** Word torn apart by the glitch — barber name after character select, loading text before redirect */
  label: string;
  variant?: "portal" | "character";
  durationMs: number;
};

/** Full-screen glitch/flash beat between flow steps (Phase 4 FX) */
export const GlitchTransition = ({ label, durationMs, variant = "portal" }: Props) => (
  <div
    className="glitch-overlay"
    data-variant={variant}
    style={{ "--glitch-ms": `${durationMs}ms` } as CSSProperties}
    aria-hidden="true"
  >
    <span className="glitch-word" data-text={label}>
      {label}
    </span>
  </div>
);
