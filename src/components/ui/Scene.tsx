import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string; screen?: string };

export const Scene = ({ children, className = "", screen }: Props) => (
  <div className={`scene ${className}`} data-screen={screen}>
    <div className="scene-steel" aria-hidden="true" />
    {children}
  </div>
);
