import { useEffect, useState } from "react";

const STEP_MS = 45;

export const StoryIntro = ({ text }: { text: string }) => {
  const characters = Array.from(text);
  const duration = characters.length * STEP_MS;
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || !text) return;

    setTyping(true);
    const finish = () => setTyping(false);
    const timer = window.setTimeout(finish, duration);
    const onMotionChange = () => {
      if (motion.matches) {
        window.clearTimeout(timer);
        finish();
      }
    };
    motion.addEventListener("change", onMotionChange);
    return () => {
      window.clearTimeout(timer);
      motion.removeEventListener("change", onMotionChange);
    };
  }, [duration, text]);

  return (
    <span className="story-intro" data-typing={typing ? "true" : undefined}>
      <span className="sr-only">{text}</span>
      <span className="story-intro-visual" aria-hidden="true">
        {characters.map((character, index) => (
          <span
            key={`${index}-${character}`}
            className="story-intro-character"
            style={{ animationDelay: `${index * STEP_MS}ms` }}
          >
            {character}
          </span>
        ))}
      </span>
    </span>
  );
};
