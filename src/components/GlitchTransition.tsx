import type { CSSProperties } from "react";

type Props = {
  label: string;
  variant?: "portal" | "character";
  durationMs: number;
};
export const GlitchTransition = ({ label, durationMs, variant = "portal" }: Props) => (
  <div
    className="glitch-overlay"
    data-variant={variant}
    style={{ "--glitch-ms": `${durationMs}ms` } as CSSProperties}
    aria-hidden="true"
  >
    <span className="glitch-word">{label}</span>
  </div>
);
