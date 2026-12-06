import { useCallback, useRef, useState } from "react";

export type CardPosition = "center" | "left" | "right" | "hidden";
type Point = { x: number; y: number };
const MIN_SWIPE_DISTANCE = 40;
export const useCarousel = (count: number, initialIndex = 0) => {
  if (!Number.isInteger(count) || count < 1) throw new Error("Carousel requires at least one card");
  const wrap = (index: number) => ((index % count) + count) % count;
  const [activeIndex, setActiveIndex] = useState(() => wrap(initialIndex));
  const dragStart = useRef<Point | null>(null);
  const goTo = useCallback(
    (index: number) => setActiveIndex(((index % count) + count) % count),
    [count],
  );
  const getPosition = (index: number): CardPosition =>
    index === activeIndex
      ? "center"
      : index === wrap(activeIndex - 1)
        ? "left"
        : index === wrap(activeIndex + 1)
          ? "right"
          : "hidden";
  const onDragStart = (point: Point) => {
    dragStart.current = point;
  };
  const onDragCancel = () => {
    dragStart.current = null;
  };
  const onDragEnd = (point: Point) => {
    const start = dragStart.current;
    onDragCancel();
    if (!start) return;
    const horizontal = start.x - point.x;
    const vertical = start.y - point.y;
    if (Math.abs(horizontal) < MIN_SWIPE_DISTANCE || Math.abs(horizontal) <= Math.abs(vertical))
      return;
    setActiveIndex((index) => wrap(index + Math.sign(horizontal)));
  };
  return { activeIndex, goTo, getPosition, onDragStart, onDragEnd, onDragCancel };
};
