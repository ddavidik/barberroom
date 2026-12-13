import { mood, type Run } from "./engine";
export const WIDTH = 640;
export const HEIGHT = 600;
const raven = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flip: number,
  state: string,
  beat: number,
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * 2, 2);
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  // Block silhouettes stay legible at phone size; head tilt conveys disapproval.
  rect("#090d16", -17, -6, 30, 28);
  rect("#29313d", -15, -4, 11, 20);
  rect("#101720", -22, 11, 13, 16);
  if (state === "happy") {
    rect("#303d4c", -29, -12 - beat * 5, 15, 9);
    rect("#556171", -34, -17 - beat * 5, 10, 7);
  } else {
    rect("#36414e", -16, 2, 14, 6);
    rect("#202b39", -13, 8, 12, 9);
  }
  ctx.save();
  ctx.translate(5, -12);
  ctx.rotate(state === "judging" ? 0.24 : 0);
  rect("#0a1019", -11, -12, 24, 25);
  rect("#313c4a", -8, -10, 16, 5);
  rect("#626872", 11, 0, 15, 5);
  rect("#363e47", 12, 5, 10, 3);
  rect(state === "happy" ? "#fff700" : "#e9e5cb", 3, -3, 6, 5);
  rect("#080b0f", 6, -2, 2, 3);
  if (state === "judging") rect("#0a1019", 1, -4, 10, 4);
  ctx.restore();
  rect("#737982", -6, 22, 3, 8);
  rect("#737982", 6, 22, 3, 8);
  rect("#737982", -10, 28, 10, 2);
  rect("#737982", 3, 28, 10, 2);
  ctx.restore();
};
export const draw = (
  ctx: CanvasRenderingContext2D,
  run: Run,
  sprite: HTMLImageElement | null,
  reduced: boolean,
) => {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#101a20";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Underground studio: rough concrete, steel braces and warm strip lighting.
  for (let y = 0; y < 310; y += 32)
    for (let x = 0; x < WIDTH; x += 64) {
      ctx.fillStyle = (x / 64 + y / 32) % 3 === 0 ? "#20292c" : "#192328";
      ctx.fillRect(x + (y % 64 ? -28 : 0), y, 62, 30);
    }
  ctx.fillStyle = "#444c43";
  ctx.fillRect(24, 24, 6, 264);
  ctx.fillRect(610, 24, 6, 264);
  ctx.fillStyle = "#fff700";
  ctx.fillRect(32, 22, 180, 4);
  ctx.fillRect(428, 22, 180, 4);
  const pulse = reduced || run.phase !== "running" ? 0 : Math.sin(run.elapsed * Math.PI * 4);
  if (sprite) {
    const height = 360;
    const width = (sprite.width / sprite.height) * height;
    ctx.drawImage(sprite, 320 - width / 2, 26 + Math.round(pulse * 2), width, height);
  }
  for (const x of [40, 484]) {
    ctx.fillStyle = "#080c10";
    ctx.fillRect(x, 179, 116, 118);
    ctx.strokeStyle = "#445254";
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 6, 185, 104, 105);
    ctx.beginPath();
    ctx.arc(x + 58, 240, 35 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#333f44";
    ctx.fillRect(x + 48, 230, 20, 20);
  }
  const state = mood(run);
  raven(ctx, 96, 113 + (state === "happy" ? pulse * 4 : 0), 1, state, pulse);
  raven(ctx, 544, 113 + (state === "happy" ? -pulse * 4 : 0), -1, state, -pulse);
  ctx.fillStyle = "#394146";
  ctx.fillRect(0, 289, 640, 14);
  ctx.fillStyle = "#070e13";
  ctx.fillRect(0, 303, 640, 297);
  for (const lane of [0, 1] as const) {
    const x = lane === 0 ? 72 : 342;
    const color = lane === 0 ? "#fff700" : "#80d7c2";
    ctx.fillStyle = "#17242b";
    ctx.fillRect(x, 318, 226, 254);
    ctx.fillStyle = "#26373c";
    ctx.fillRect(x + 110, 318, 4, 240);
    ctx.fillStyle = color;
    ctx.globalAlpha = run.elapsed - run.flashes[lane] < 0.14 ? 0.5 : 0.08;
    ctx.fillRect(x, 526, 226, 44);
    ctx.globalAlpha = 1;
    ctx.fillRect(x, 546, 226, 4);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 528, 226, 40);
    for (const note of run.notes) {
      if (note.lane !== lane || note.result) continue;
      const remaining = note.at - run.elapsed;
      if (remaining > 1.75 || remaining < -0.17) continue;
      const y = 546 - (remaining / 1.75) * 226;
      ctx.fillStyle = "#000";
      ctx.fillRect(x + 21, y - 9, 188, 22);
      ctx.fillStyle = color;
      ctx.fillRect(x + 17, y - 13, 188, 22);
      ctx.fillStyle = "#ffffff88";
      ctx.fillRect(x + 21, y - 11, 180, 4);
    }
  }
  ctx.fillStyle = "#7d8987";
  for (let i = 0; i < 8; i++) ctx.fillRect(244 + i * 20, 296, 10, 3);
};
