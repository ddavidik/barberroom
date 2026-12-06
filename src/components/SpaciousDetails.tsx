import { useId, type ReactNode } from "react";
import { useSfx } from "~/hooks/useSfx";

type Props = {
  className?: string;
  label: string;
  preview?: string;
  expanded: boolean;
  onChange: (expanded: boolean) => void;
  children: ReactNode;
};
export const SpaciousDetails = ({
  className = "",
  label,
  preview,
  expanded,
  onChange,
  children,
}: Props) => {
  const id = useId();
  const play = useSfx();
  return (
    <div className={`${className} disclosure`} data-open={expanded}>
      <button
        className="disclosure-toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={preview && !expanded ? `${id}-preview` : undefined}
        onClick={() => {
          onChange(!expanded);
          play(expanded ? "toggleOff" : "toggleOn");
        }}
      >
        <span className="disclosure-heading">
          <span id={`${id}-label`}>{label}</span>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M1 7h14v2H1Z" fill="currentColor" />
            {!expanded && <path d="M7 1h2v14H7Z" fill="currentColor" />}
          </svg>
        </span>
        {preview && !expanded && (
          <span className="disclosure-preview" id={`${id}-preview`}>
            {preview}
          </span>
        )}
      </button>
      <div className="disclosure-body" id={id} hidden={!expanded} inert={!expanded}>
        <div>{children}</div>
      </div>
    </div>
  );
};
