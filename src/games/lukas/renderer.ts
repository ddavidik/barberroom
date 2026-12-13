import {
  BIRDS,
  BOGS,
  chargeRange,
  goldenActive,
  HUT,
  PATCHES,
  ROCKS,
  countBirds,
  type Point,
  type Run,
} from "./engine";

export const VIEW_WIDTH = 864;
export const VIEW_HEIGHT = 660;
const CHARACTER_CROP_LEFT = 240 / 1122;
const CHARACTER_CROP_WIDTH = 650 / 1122;
export const project = (p: Point): Point => ({ x: p.x, y: 140 + p.y * 0.72 });
export const unproject = (p: Point): Point => ({ x: p.x, y: (p.y - 140) / 0.72 });
const polygon = (ctx: CanvasRenderingContext2D, color: string, points: number[][]) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x!, y!) : ctx.moveTo(x!, y!)));
  ctx.closePath();
  ctx.fill();
};
const ellipse = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};
const heather = (
  ctx: CanvasRenderingContext2D,
  p: Point,
  id: number,
  run: Run,
  reduced: boolean,
) => {
  const at = project(p);
  const occupied = run.birds.some(
    (bird, index) => bird.patch === id && !run.flushed[index] && !bird.hop,
  );
  const emptied = !occupied && run.emptied.includes(id);
  const rustle = occupied && (reduced || Math.sin(run.elapsed * 3 + id) > 0.15);
  const shake = rustle && !reduced ? Math.round(Math.sin(run.elapsed * 20 + id) * 2) : 0;
  ellipse(ctx, at.x, at.y + 3, 26, 12, "#303b32");
  for (let i = 0; i < 12; i++) {
    const x = at.x - 25 + ((i * 17) % 47) + shake;
    const y = at.y - ((i * 7) % 17);
    ctx.fillStyle = emptied ? "#536347" : "#495344";
    ctx.fillRect(x, y, 6, 15);
    ctx.fillStyle = emptied ? "#758466" : ["#956579", "#bc8293", "#704859"][i % 3]!;
    ctx.fillRect(x - 2, y - 5, 8, 6);
  }
  if (rustle) {
    ctx.strokeStyle = "#f0dc9d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(at.x - 13, at.y - 27);
    ctx.lineTo(at.x - 17, at.y - 33);
    ctx.moveTo(at.x, at.y - 29);
    ctx.lineTo(at.x, at.y - 37);
    ctx.moveTo(at.x + 13, at.y - 27);
    ctx.lineTo(at.x + 17, at.y - 33);
    ctx.stroke();
  }
  if (emptied) {
    ctx.fillStyle = "#ddd3b0";
    ctx.fillRect(at.x - 6, at.y + 2, 12, 3);
  }
};
const rock = (ctx: CanvasRenderingContext2D, p: (typeof ROCKS)[number]) => {
  const { x, y } = project(p);
  const r = p.r;
  ellipse(ctx, x + 5, y + 8, r + 8, r * 0.48, "#273d32a0");
  polygon(ctx, "#536163", [
    [x - r, y],
    [x - r * 0.65, y - r * 0.65],
    [x + r * 0.25, y - r * 0.85],
    [x + r, y - r * 0.2],
    [x + r * 0.8, y + r * 0.25],
    [x - r * 0.45, y + r * 0.4],
  ]);
  polygon(ctx, "#87928a", [
    [x - r, y],
    [x - r * 0.65, y - r * 0.65],
    [x + r * 0.25, y - r * 0.85],
    [x + r * 0.35, y - r * 0.25],
    [x - r * 0.2, y - r * 0.05],
  ]);
  polygon(ctx, "#687e57", [
    [x - r * 0.4, y + r * 0.3],
    [x + r * 0.7, y + r * 0.13],
    [x + r * 0.6, y + r * 0.4],
    [x - r * 0.5, y + r * 0.45],
  ]);
  ctx.fillStyle = "#b0b3a0";
  ctx.fillRect(x - r * 0.55, y - r * 0.55, 10, 3);
};
const hut = (ctx: CanvasRenderingContext2D, label: string, returning: boolean) => {
  const { x, y } = project(HUT);
  ellipse(ctx, x, y, 45, 20, returning ? "#fff70040" : "#282f2690");
  ctx.fillStyle = "#544c3c";
  ctx.fillRect(x - 43, y - 70, 83, 55);
  for (let row = 0; row < 5; row++) {
    ctx.fillStyle = row % 2 ? "#85765a" : "#776a51";
    ctx.fillRect(x - 40, y - 68 + row * 10, 77, 8);
  }
  polygon(ctx, "#282e31", [
    [x - 55, y - 69],
    [x - 10, y - 112],
    [x + 52, y - 73],
    [x + 42, y - 63],
  ]);
  polygon(ctx, "#657175", [
    [x - 55, y - 69],
    [x - 10, y - 112],
    [x + 1, y - 99],
    [x - 37, y - 67],
  ]);
  ctx.fillStyle = "#323636";
  ctx.fillRect(x + 20, y - 113, 10, 24);
  ctx.fillStyle = "#171f1d";
  ctx.fillRect(x - 9, y - 52, 22, 38);
  ctx.fillStyle = returning ? "#fff700" : "#d9ad5a";
  ctx.fillRect(x - 33, y - 53, 15, 15);
  ctx.fillStyle = "#b3a085";
  ctx.fillRect(x - 14, y - 16, 34, 6);
  ctx.fillStyle = returning ? "#fff700" : "#e7dac0";
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 28);
  if (returning) {
    ctx.strokeStyle = "#fff700";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 34, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
};
export const drawMoor = (
  ctx: CanvasRenderingContext2D,
  run: Run,
  sprite: HTMLImageElement | null,
  whistleSprite: HTMLImageElement | null,
  reduced: boolean,
  copy: { hut: string; region: string; returnLabel: string },
) => {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(VIEW_WIDTH / 720, VIEW_HEIGHT / 600);
  ctx.fillStyle = "#8caaa9";
  ctx.fillRect(0, 0, 720, 600);
  polygon(ctx, "#6c8989", [
    [0, 95],
    [95, 21],
    [161, 66],
    [256, 4],
    [378, 98],
    [446, 41],
    [550, 102],
    [645, 30],
    [720, 79],
    [720, 180],
    [0, 180],
  ]);
  polygon(ctx, "#506d68", [
    [0, 130],
    [80, 93],
    [186, 141],
    [295, 72],
    [394, 132],
    [525, 82],
    [620, 148],
    [720, 107],
    [720, 210],
    [0, 210],
  ]);
  polygon(ctx, "#738069", [
    [0, 170],
    [116, 123],
    [282, 145],
    [422, 110],
    [560, 155],
    [720, 137],
    [720, 600],
    [0, 600],
  ]);
  ctx.fillStyle = "#d9e0c41a";
  ctx.fillRect(0, 124, 720, 11);
  ctx.fillRect(100, 143, 510, 5);
  // Authored paths and deterministic grass retain their position across frames.
  ctx.strokeStyle = "#9c957060";
  ctx.lineWidth = 33;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(84, 494);
  ctx.bezierCurveTo(100, 407, 356, 453, 330, 332);
  ctx.bezierCurveTo(286, 201, 562, 239, 625, 488);
  ctx.stroke();
  for (let i = 0; i < 1000; i++) {
    const x = (i * 137 + 19) % 720;
    const y = 155 + ((i * 89) % 428);
    ctx.fillStyle = ["#52664c60", "#a3a47a70", "#40594445", "#b1ad7c50"][i % 4]!;
    ctx.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
  }
  ctx.restore();
  ctx.fillStyle = "#18332d";
  ctx.fillRect(19, 22, 260, 30);
  ctx.fillStyle = "#d3ddbc";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "left";
  ctx.fillText(copy.region, 30, 42);
  for (const bog of BOGS) {
    const p = project(bog);
    ellipse(ctx, p.x, p.y, bog.rx, bog.ry * 0.72, "#394f48");
    ellipse(ctx, p.x - 5, p.y - 2, bog.rx * 0.75, bog.ry * 0.48, "#526c60");
    for (let i = 0; i < 7; i++) {
      const x = p.x - bog.rx * 0.7 + i * bog.rx * 0.21;
      ctx.fillStyle = "#9aac7e";
      ctx.fillRect(x, p.y + ((i % 3) - 1) * 8, 9, 2);
      ctx.fillStyle = "#263e32";
      ctx.fillRect(x, p.y + ((i % 3) - 1) * 8 - 9, 2, 9);
    }
  }
  const player = project(run.player);
  const reach = chargeRange(run);
  ctx.strokeStyle = run.cooldown > 0 ? "#eee3aa35" : "#fff4b078";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.ellipse(player.x, player.y, reach, reach * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (run.pulse > 0) {
    const radius = reduced ? run.pulseRange : run.pulseRange * (1 - run.pulse / 0.8);
    ctx.strokeStyle = "#fff700";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, radius, radius * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (run.path.length) {
    ctx.strokeStyle = "#e5e9bd70";
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    for (const step of run.path) {
      const p = project(step);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    const end = project(run.path.at(-1)!);
    ctx.strokeRect(end.x - 5, end.y - 4, 10, 8);
  }
  const returning = countBirds(run) === BIRDS;
  const layers: { y: number; draw: () => void }[] = [
    ...ROCKS.map((p) => ({ y: p.y, draw: () => rock(ctx, p) })),
    ...PATCHES.map((p, id) => ({ y: p.y, draw: () => heather(ctx, p, id, run, reduced) })),
    { y: HUT.y - 15, draw: () => hut(ctx, returning ? copy.returnLabel : copy.hut, returning) },
    {
      y: run.player.y,
      draw: () => {
        ellipse(ctx, player.x, player.y, 17, 7, "#20312985");
        const bob = !reduced && run.walking ? Math.sin(run.elapsed * 17) * 2 : 0;
        const image = (run.pulse > 0 || run.charging) && whistleSprite ? whistleSprite : sprite;
        if (image) {
          ctx.save();
          ctx.translate(Math.round(player.x), Math.round(player.y + bob));
          // Keep tattoo handedness; do not mirror the approved character.
          ctx.drawImage(
            image,
            image.naturalWidth * CHARACTER_CROP_LEFT,
            0,
            image.naturalWidth * CHARACTER_CROP_WIDTH,
            image.naturalHeight,
            -26,
            -94,
            48,
            98,
          );
          ctx.restore();
        }
        if (run.phase === "won") {
          ctx.strokeStyle = "#fff700";
          ctx.lineWidth = 3;
          for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI) / 4 + Math.PI;
            ctx.beginPath();
            ctx.moveTo(player.x + Math.cos(a) * 32, player.y - 65 + Math.sin(a) * 38);
            ctx.lineTo(player.x + Math.cos(a) * 39, player.y - 65 + Math.sin(a) * 46);
            ctx.stroke();
          }
        }
      },
    },
  ];
  layers.sort((a, b) => a.y - b.y).forEach((layer) => layer.draw());
  for (const bird of run.birds) {
    if (!bird.hop) continue;
    const start = project(bird.hop.from),
      end = project(PATCHES[bird.patch]!);
    const t = reduced ? 1 : Math.min(1, bird.hop.age / 0.8);
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t - Math.sin(t * Math.PI) * 45;
    ctx.strokeStyle = "#efc786";
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ellipse(ctx, x, y - 12, 12, 8, "#583e2a");
    ctx.fillStyle = "#d85131";
    ctx.fillRect(x + 4, y - 24, 9, 6);
    ctx.fillStyle = "#f3d1a0";
    ctx.fillRect(x + 10, y - 19, 7, 3);
  }
  if (goldenActive(run)) {
    const p = project(PATCHES[run.golden.patch]!);
    ellipse(ctx, p.x, p.y - 6, 33, 22, "#ffde4b44");
    ellipse(ctx, p.x, p.y - 18, 13, 9, "#ffcb29");
    ctx.fillStyle = "#fff8ad";
    ctx.fillRect(p.x + 6, p.y - 31, 9, 9);
    ctx.fillStyle = "#ff8b22";
    ctx.fillRect(p.x + 13, p.y - 26, 7, 3);
    ctx.fillStyle = "#fff7a3";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("+300", p.x, p.y - 43);
    ctx.strokeStyle = "#ffe55e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y - 16,
      31,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - (run.elapsed - run.golden.at) / 12),
    );
    ctx.stroke();
  }
  for (const flight of run.flights) {
    const p = project(flight.origin);
    const t = reduced ? 0.35 : flight.age;
    const x = p.x + (flight.id % 2 ? 1 : -1) * t * 58;
    const y = p.y - 35 - t * 92;
    ctx.globalAlpha = Math.min(1, (1.5 - flight.age) * 2);
    ellipse(ctx, x, y, 13, 8, flight.golden ? "#ffc72b" : "#3d302b");
    const flap = reduced ? 8 : Math.sin(flight.age * 26) * 13;
    polygon(ctx, flight.golden ? "#fff49c" : "#66503d", [
      [x - 3, y],
      [x - 21, y - flap - 8],
      [x - 13, y + 5],
      [x + 4, y + 3],
    ]);
    ctx.fillStyle = "#d85131";
    ctx.fillRect(x + 6, y - 11, 8, 4);
    ctx.fillStyle = "#eed59b";
    ctx.fillRect(x + 12, y - 5, 7, 3);
    ctx.fillStyle = "#fff8d1";
    ctx.fillRect(x + 8, y - 7, 2, 2);
    ctx.fillStyle = "#fff700";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText(flight.golden ? "+300" : "+100", x, y - 25);
    ctx.globalAlpha = 1;
  }
  if (run.returnAt !== null) {
    const age = Math.max(0, run.elapsed - run.returnAt);
    const strength = reduced ? 1 : Math.min(1, age / 2.5);
    const clock = reduced ? 0 : age;
    ctx.save();
    // Keep a clear pocket around Lukáš while the rest of the moor disappears.
    const mist = ctx.createRadialGradient(
      player.x,
      player.y - 35,
      48,
      player.x,
      player.y - 35,
      180,
    );
    mist.addColorStop(0, "rgba(186,201,202,0)");
    mist.addColorStop(0.28, "rgba(186,201,202,0.16)");
    mist.addColorStop(0.7, `rgba(174,193,197,${0.65 + strength * 0.2})`);
    mist.addColorStop(1, `rgba(172,191,195,${0.8 + strength * 0.16})`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Moving banks stay outside the readable player pocket. No flashing.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.arc(player.x, player.y - 35, 92, 0, Math.PI * 2);
    ctx.clip("evenodd");
    for (let i = 0; i < 7; i++) {
      const x = ((i * 173 + clock * (i % 2 ? 24 : -18) + 2000) % (VIEW_WIDTH + 440)) - 220;
      const y = 90 + i * 86 + Math.sin(clock * 0.35 + i) * 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2.8, 0.65);
      const bank = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
      bank.addColorStop(0, `rgba(229,237,230,${0.24 + strength * 0.18})`);
      bank.addColorStop(1, "rgba(229,237,230,0)");
      ctx.fillStyle = bank;
      ctx.fillRect(-120, -120, 240, 240);
      ctx.restore();
    }
    ctx.restore();

    const home = project(HUT);
    const beacon = ctx.createRadialGradient(
      home.x - 25,
      home.y - 45,
      2,
      home.x - 25,
      home.y - 45,
      95,
    );
    beacon.addColorStop(0, "rgba(255,247,0,0.85)");
    beacon.addColorStop(0.3, "rgba(255,225,75,0.32)");
    beacon.addColorStop(1, "rgba(255,225,75,0)");
    ctx.fillStyle = beacon;
    ctx.fillRect(home.x - 125, home.y - 145, 200, 200);
    polygon(ctx, "#fff4ad38", [
      [home.x - 29, home.y - 45],
      [home.x - 70, 0],
      [home.x + 20, 0],
      [home.x - 21, home.y - 45],
    ]);
    ctx.strokeStyle = "#fff700";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(home.x, home.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.hypot(player.x - home.x, player.y - home.y) > 100) hut(ctx, copy.returnLabel, true);
    ctx.fillStyle = "#fff9bd";
    ctx.fillRect(home.x - 33, home.y - 53, 15, 15);
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#23362f";
    ctx.fillRect(home.x - 60, home.y + 17, 120, 22);
    ctx.fillStyle = "#fff700";
    ctx.fillText(copy.returnLabel, home.x, home.y + 33);
    ctx.restore();
  }
};
