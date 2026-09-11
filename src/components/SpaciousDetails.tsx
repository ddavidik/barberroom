import { Children, isValidElement, useEffect, useId, useState, type ReactNode } from "react";
import { useSfx } from "~/hooks/useSfx";

type Props = {
  className: string;
  children: ReactNode;
  active?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** User choice overrides the viewport default, including when changing characters. */
export const SpaciousDetails = ({
  className,
  children,
  active = true,
  open,
  onOpenChange,
}: Props) => {
  const [roomy, setRoomy] = useState(false);
  const [choice, setChoice] = useState<boolean>();
  const id = useId();
  const play = useSfx();
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1100px) and (min-height: 900px)");
    const update = () => setRoomy(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const expanded = active && (open ?? choice ?? roomy);
  const [heading, ...body] = Children.toArray(children);
  const label = isValidElement<{ children: ReactNode }>(heading) ? heading.props.children : heading;
  return (
    <div className={`${className} disclosure`} data-open={expanded}>
      <button
        className="disclosure-toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => {
          const next = !expanded;
          setChoice(next);
          onOpenChange?.(next);
          play(next ? "select" : "back");
        }}
      >
        <span aria-hidden="true">{expanded ? "▾" : "▸"}</span> {label}
      </button>
      <div className="disclosure-body" id={id} inert={!expanded} aria-hidden={!expanded}>
        <div>{body}</div>
      </div>
    </div>
  );
};
