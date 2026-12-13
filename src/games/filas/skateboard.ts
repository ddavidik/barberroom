import type { kickflipPose } from "./animation";

type Point = { x: number; y: number; depth: number };
type Layer = { depth: number; paint: () => void };

// Orthographic projection keeps deck art, trucks and wheels on the same rigid board.
export const drawSkateboard = (
  ctx: CanvasRenderingContext2D,
  pose: ReturnType<typeof kickflipPose>,
  underside: HTMLImageElement | null,
) => {
  const rollCos = Math.cos(pose.roll),
    rollSin = Math.sin(pose.roll);
  const pitchCos = Math.cos(pose.pitch),
    pitchSin = Math.sin(pose.pitch);
  const cameraCos = Math.cos(0.5),
    cameraSin = Math.sin(0.5);
  const point = (x: number, y: number, z: number): Point => {
    const rolledY = y * rollCos - z * rollSin;
    const rolledZ = y * rollSin + z * rollCos;
    // Pop about the rear foot instead of tipping both feet through the deck.
    const pitchedX = (x + 24) * pitchCos - rolledY * pitchSin - 24;
    const pitchedY = (x + 24) * pitchSin + rolledY * pitchCos;
    return {
      x: pitchedX,
      y: pitchedY * cameraCos + rolledZ * cameraSin + pose.boardDrop,
      depth: -pitchedY * cameraSin + rolledZ * cameraCos,
    };
  };
  const layers: Layer[] = [];
  const polygon = (points: Point[]) => {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };
  const outline: [number, number][] = [];
  for (let cap = 0; cap < 2; cap++) {
    for (let i = 0; i <= 10; i++) {
      const angle = -Math.PI / 2 + cap * Math.PI + (i * Math.PI) / 10;
      outline.push([(cap === 0 ? 28 : -28) + Math.cos(angle) * 10, Math.sin(angle) * 10]);
    }
  }
  const deckPoint = (x: number, z: number, y: number) =>
    point(x, y - Math.max(0, (Math.abs(x) - 27) / 11) ** 2 * 3, z);
  const top = outline.map(([x, z]) => deckPoint(x, z, -1));
  const bottom = outline.map(([x, z]) => deckPoint(x, z, 1));
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    const points = [top[i]!, top[next]!, bottom[next]!, bottom[i]!];
    layers.push({
      depth: points.reduce((sum, p) => sum + p.depth, 0) / 4,
      paint: () => {
        polygon(points);
        ctx.fillStyle = "#a38b61";
        ctx.fill();
      },
    });
  }
  const origin = point(0, 0, 0),
    u = point(1, 0, 0),
    v = point(0, 0, 1);
  const determinant = (u.x - origin.x) * (v.y - origin.y) - (u.y - origin.y) * (v.x - origin.x);
  const grip = determinant > 0;
  const face = grip ? top : bottom;
  const center = point(0, grip ? -1 : 1, 0);
  layers.push({
    depth: center.depth,
    paint: () => {
      polygon(face);
      ctx.fillStyle = grip ? "#161b18" : "#e8e3d5";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.transform(
        u.x - origin.x,
        u.y - origin.y,
        v.x - origin.x,
        v.y - origin.y,
        center.x,
        center.y,
      );
      if (!grip && underside && Math.abs(determinant) > 0.025) {
        // Sample the supplied print directly, with the skull facing the nose.
        ctx.scale(1, -1);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(underside, 17, 14, 91, 320, -10, -38, 20, 76);
      } else if (grip) {
        ctx.fillStyle = "#8e9583";
        for (const x of [-24, 24])
          for (const z of [-5, 5]) {
            ctx.beginPath();
            ctx.arc(x, z, 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
      }
      ctx.restore();
      polygon(face);
      ctx.strokeStyle = "#beab82";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    },
  });
  for (const x of [-24, 24]) {
    const ends = [point(x, 7, -9), point(x, 7, 9)];
    layers.push({
      depth: (ends[0]!.depth + ends[1]!.depth) / 2,
      paint: () => {
        ctx.strokeStyle = "#9ea396";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ends[0]!.x, ends[0]!.y);
        ctx.lineTo(ends[1]!.x, ends[1]!.y);
        ctx.stroke();
        const mount = point(x, 1, 0),
          axle = point(x, 7, 0);
        ctx.beginPath();
        ctx.moveTo(mount.x, mount.y);
        ctx.lineTo(axle.x, axle.y);
        ctx.stroke();
      },
    });
    for (const z of [-10, 10]) {
      const center = point(x, 9, z),
        horizontal = point(x + 1, 9, z),
        vertical = point(x, 10, z);
      layers.push({
        depth: center.depth,
        paint: () => {
          ctx.save();
          ctx.transform(
            horizontal.x - center.x,
            horizontal.y - center.y,
            vertical.x - center.x,
            vertical.y - center.y,
            center.x,
            center.y,
          );
          ctx.fillStyle = z > 0 ? "#ece9d5" : "#b9bdad";
          ctx.beginPath();
          ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#454c40";
          ctx.beginPath();
          ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }
  }
  layers.sort((a, b) => a.depth - b.depth).forEach((layer) => layer.paint());
};
