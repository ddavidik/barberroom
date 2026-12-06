import site from "@content/site.json";
import { useSettings } from "~/context/SettingsContext";
import { useSfx } from "~/hooks/useSfx";

const copy = site.cs.booking.options;

export const SoundSwitch = ({ labelledBy }: { labelledBy?: string }) => {
  const { sound, setSound } = useSettings();
  const play = useSfx();
  return (
    <button
      type="button"
      role="switch"
      className="arcade-sound"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : copy.sound}
      aria-checked={sound}
      onClick={() => {
        setSound(!sound);
        if (!sound) play("select", true);
      }}
    >
      <span className="arcade-sound-state" aria-hidden="true">
        {sound ? copy.on : copy.off}
      </span>
      <span className="arcade-rocker" aria-hidden="true">
        <span className="arcade-rocker-paddle">
          <span className="arcade-rocker-on">
            <span className="arcade-rocker-light" />
            <svg viewBox="0 0 12 14" width="12" height="14">
              <path d="M6 2v10" />
            </svg>
          </span>
          <span className="arcade-rocker-off">
            <svg viewBox="0 0 12 14" width="12" height="14">
              <path d="M3 3h6v8H3z" />
            </svg>
          </span>
        </span>
      </span>
    </button>
  );
};
