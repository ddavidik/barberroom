import { FLOOR, PLAYER_X, endlessTravel, shopOffset, type Run } from "./engine";
import { kickflipPose } from "./animation";
import { drawSkateboard } from "./skateboard";

// Canvas-native interpretation of the reference: tall transom, grey double doors,
// red interior, yellow window neon, ring handles and a projecting white sign.
const drawShop = (
  ctx: CanvasRenderingContext2D,
  doorX: number,
  sign: string,
  signImage: HTMLImageElement | null,
) => {
  ctx.save();
  ctx.translate(doorX, FLOOR);
  ctx.fillStyle = "#292724";
  ctx.fillRect(-102, -327, 242, 327);
  ctx.fillStyle = "#62584b";
  ctx.fillRect(-98, -321, 20, 321);
  ctx.fillRect(84, -321, 22, 321);
  ctx.fillStyle = "#191e1b";
  ctx.fillRect(-79, -312, 164, 312);
  const red = ctx.createLinearGradient(0, -310, 0, 0);
  red.addColorStop(0, "#40201e");
  red.addColorStop(0.55, "#a52b22");
  red.addColorStop(1, "#441e1b");
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.roundRect(-70, -306, 146, 296, [54, 54, 0, 0]);
  ctx.fill();
  ctx.fillStyle = "#321f1e";
  ctx.fillRect(-61, -237, 128, 14);
  ctx.fillRect(-60, -66, 122, 7);
  // Interior pendant and slatted partition.
  ctx.fillRect(-40, -293, 2, 34);
  ctx.beginPath();
  ctx.moveTo(-48, -256);
  ctx.lineTo(-29, -256);
  ctx.lineTo(-34, -266);
  ctx.lineTo(-43, -266);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#be6150";
  for (let x = -62; x < 70; x += 12) ctx.fillRect(x, -224, 4, 20);
  ctx.fillStyle = "#55544e";
  ctx.fillRect(-77, -204, 161, 10);
  ctx.fillRect(-77, -204, 9, 204);
  ctx.fillRect(75, -204, 9, 204);
  ctx.fillRect(-3, -198, 8, 198);
  ctx.fillRect(-77, -16, 161, 8);
  ctx.fillStyle = "#757065";
  ctx.fillRect(-74, -193, 2, 174);
  ctx.fillRect(78, -193, 2, 174);
  ctx.fillStyle = "#ffec65";
  ctx.shadowColor = "#ff2200";
  ctx.shadowBlur = 15;
  ctx.font = "17px sans-serif";
  ctx.textAlign = "center";
  const words = sign.split(" ");
  ctx.fillText(words[0] ?? sign, -36, -149, 61);
  ctx.fillText(words.slice(1).join(" "), -36, -128, 61);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#c6583b33";
  ctx.fillRect(-66, -185, 63, 168);
  // Circular pull handles sit on either side of the centre seam.
  ctx.strokeStyle = "#151916";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-10, -64, 15, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12, -64, 15, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = "#b0a58a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-10, -65, 15, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12, -65, 15, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = "#807360";
  ctx.fillRect(-88, -5, 184, 7);
  ctx.fillStyle = "#161e1c";
  ctx.fillRect(101, -242, 19, 57);
  ctx.save();
  ctx.translate(108, -249);
  ctx.transform(1, -0.35, 0, 1, 0, 0);
  ctx.fillStyle = "#e1e9e1";
  ctx.shadowColor = "#e3f4ff";
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.roundRect(0, 0, 49, 64, 4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  if (signImage) {
    // Sample the supplied photo directly: preserve every original graffiti stroke.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(signImage, 0, 0, signImage.width, signImage.height, 0, 0, 49, 64);
  } else {
    ctx.fillStyle = "#242b27";
    ctx.font = "bold 8px monospace";
    ctx.fillText(words[0] ?? sign, 24, 27, 43);
    ctx.fillText(words.slice(1).join(" "), 24, 40, 43);
  }
  ctx.restore();
  ctx.restore();
};

type Labels = { streetSign: string; shopSign: string; district: string };
export const drawStreet = (
  ctx: CanvasRenderingContext2D,
  width: number,
  run: Run,
  sprite: HTMLImageElement | null,
  labels: Labels,
  reduced: boolean,
  signImage: HTMLImageElement | null = null,
  deckImage: HTMLImageElement | null = null,
) => {
  const scroll = run.distance * 12;
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR);
  sky.addColorStop(0, "#303c40");
  sky.addColorStop(1, "#a49c80");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, 440);
  // Layered roofline and tram wires anchor the run in an industrial street.
  const skylineScroll = scroll * 0.12;
  const firstBuilding = Math.floor(skylineScroll / 140) - 1;
  for (let i = firstBuilding; i < firstBuilding + Math.ceil(width / 140) + 3; i++) {
    const x = i * 140 - skylineScroll;
    const top = 64 + ((((i + 20) % 3) + 3) % 3) * 18;
    ctx.fillStyle = "#46504e";
    ctx.fillRect(x, top, 130, 220);
    ctx.fillStyle = "#303a39";
    ctx.fillRect(x - 4, top, 138, 7);
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = col % 3 === 0 ? "#9b9970" : "#283536";
        ctx.fillRect(x + 12 + col * 28, top + 20 + row * 42, 12, 23);
      }
  }
  ctx.strokeStyle = "#242d2d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 35);
  ctx.lineTo(width, 60);
  ctx.moveTo(0, 56);
  ctx.lineTo(width, 39);
  ctx.stroke();
  ctx.fillStyle = "#555952";
  ctx.fillRect(0, 204, width, 150);
  const frontageScroll = scroll * 0.45;
  const firstFrontage = Math.floor(frontageScroll / 300) - 1;
  for (let i = firstFrontage; i < firstFrontage + Math.ceil(width / 300) + 3; i++) {
    const x = i * 300 - frontageScroll;
    ctx.fillStyle = "#333b37";
    ctx.fillRect(x, 217, 224, 125);
    ctx.fillStyle = "#71746a";
    for (let y = 221; y < 341; y += 9) ctx.fillRect(x, y, 224, 2);
    ctx.fillStyle = "#242d28";
    ctx.fillRect(x + 233, 220, 54, 134);
    ctx.fillStyle = "#fff700";
    ctx.fillRect(x + 240, 230, 4, 64);
    ctx.save();
    ctx.translate(x + 18, 299);
    ctx.rotate(-0.07);
    ctx.strokeStyle = "#c7c6a7";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, -16);
    ctx.lineTo(34, -35);
    ctx.lineTo(27, -8);
    ctx.lineTo(64, -31);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#c84b2c";
    ctx.fillRect(x + 29, 310, 105, 4);
  }
  ctx.fillStyle = "#b2ad91";
  ctx.fillRect(0, FLOOR, width, 9);
  ctx.fillStyle = "#1b2423";
  ctx.fillRect(0, FLOOR + 9, width, 90);
  ctx.fillStyle = "#4c5449";
  for (let i = -1; i < width / 90 + 2; i++) ctx.fillRect(i * 90 - (scroll % 90), 396, 38, 3);
  ctx.font = "11px monospace";
  ctx.fillStyle = "#9ca68c";
  ctx.fillText(labels.district, 20, 428);
  const shopX = PLAYER_X + (run.endless ? -endlessTravel(run.elapsed) : shopOffset(run.elapsed));
  if (shopX < width + 110 && shopX > -150) drawShop(ctx, shopX, labels.shopSign, signImage);
  for (const obstacle of run.obstacles) {
    const x = obstacle.x;
    if (obstacle.kind === "crate") {
      ctx.fillStyle = "#30271d";
      ctx.fillRect(x - 3, FLOOR - 48, 50, 48);
      ctx.fillStyle = "#bc8044";
      ctx.fillRect(x, FLOOR - 45, 44, 42);
      ctx.strokeStyle = "#654627";
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 5, FLOOR - 40, 34, 31);
      ctx.beginPath();
      ctx.moveTo(x + 5, FLOOR - 10);
      ctx.lineTo(x + 39, FLOOR - 40);
      ctx.stroke();
      ctx.fillStyle = "#fff700";
      ctx.fillRect(x, FLOOR - 48, 44, 5);
    } else {
      ctx.fillStyle = "#252c29";
      ctx.fillRect(x + 12, 0, 3, FLOOR - 186);
      ctx.fillRect(x + 60, 0, 3, FLOOR - 186);
      ctx.fillStyle = "#202823";
      ctx.fillRect(x, FLOOR - 190, 76, 48);
      ctx.strokeStyle = "#fff700";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, FLOOR - 188, 72, 44);
      ctx.fillStyle = "#fff700";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText(labels.streetSign, x + 38, FLOOR - 163);
      ctx.textAlign = "left";
      ctx.fillStyle = "#ff552e";
      ctx.fillRect(x + 4, FLOOR - 148, 68, 4);
    }
  }
  ctx.fillStyle = "#0006";
  ctx.beginPath();
  ctx.ellipse(PLAYER_X, FLOOR + 3, 39 - run.height * 0.08, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const pose = kickflipPose(run, reduced);
  if (pose.impact > 0) {
    ctx.strokeStyle = `rgba(209, 198, 163, ${pose.impact * 0.6})`;
    ctx.lineWidth = 2;
    const spread = (1 - pose.impact) * 18;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(PLAYER_X + side * (28 + spread), FLOOR + 1);
      ctx.lineTo(PLAYER_X + side * (35 + spread), FLOOR - 3);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(PLAYER_X, FLOOR - run.height - 14);
  if (run.phase === "crashed" && !reduced) ctx.rotate(-0.24);
  drawSkateboard(ctx, pose, deckImage);
  if (sprite) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const bob =
      reduced || run.phase !== "running" || run.height > 0 || pose.frame !== 0
        ? 0
        : Math.sin(run.elapsed * 12) * 1.3;
    const frameWidth = sprite.naturalWidth / 5;
    const frameHeight = sprite.naturalHeight / 2;
    // Atlas cells share a foot baseline; crop from actual delivered dimensions.
    const scale = 119 / 276;
    ctx.drawImage(
      sprite,
      (pose.frame % 5) * frameWidth,
      Math.floor(pose.frame / 5) * frameHeight,
      frameWidth,
      frameHeight,
      -160 * scale,
      -350 * scale - 2 + bob,
      320 * scale,
      384 * scale,
    );
  }
  ctx.restore();
};
