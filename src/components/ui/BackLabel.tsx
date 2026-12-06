import type { ReactNode } from "react";

export const BackLabel = ({ children }: { children: ReactNode }) => (
  <>
    <svg viewBox="0 0 20 16" width="20" height="16" aria-hidden="true">
      <path d="M6 0h4v3H7v3h13v4H7v3h3v3H6v-3H3v-3H0V6h3V3h3Z" fill="currentColor" />
    </svg>
    <span>{children}</span>
  </>
);
