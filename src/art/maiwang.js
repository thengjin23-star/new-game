// (3.2) 脈望 (world/maiwang.js), painted for both views: a ring as if plaited of one hair, not much larger than a coin. Rolling,
// it stands on its edge — thin as a line if it comes at you, round if it goes by; stiff in the light, it lies flat, and in the
// middle of it two characters show, one over the other, too faint to be sure of.

const R = 7.4;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lying = (m) => m.state === 'stiff' || (m.state === 'lie' && m.t > 0.3);

/** How it stands to be seen: { wide, tall (half of each), up (its middle above the ground), tilt }. */
export function maiLook(m) {
  if (lying(m)) return { wide: R, tall: R * 0.56, up: R * 0.45, tilt: 0 };
  const [dx, dy] = m.dir;
  const l = Math.hypot(dx, dy) || 1;
  return { wide: Math.max(1.5, R * Math.abs(dx / l)), tall: R, up: R + 0.6, tilt: clamp((dx / l) * (dy / l), -0.5, 0.5) * 0.5 };
}

/** Foot at (0, 0). dark: where it is, it is dark. */
export function drawMai(ctx, m, t, { dark = false } = {}) {
  const { wide, tall, up, tilt } = maiLook(m);
  const flat = lying(m);
  const moving = m.state === 'roll' || m.state === 'dart' || m.state === 'back';
  ctx.save();
  ctx.translate(0, -up);
  // (loose ends of it, left behind in the air as it goes)
  if (moving) {
    const l = Math.hypot(...m.dir) || 1;
    const [bx, by] = [-m.dir[0] / l, (-m.dir[1] / l) * 0.6];
    for (let k = 1; k <= 3; k++) {
      ctx.strokeStyle = dark ? `rgba(178,180,196,${0.34 / k})` : `rgba(58,46,38,${0.4 / k})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(bx * k * 5.5, by * k * 5.5, Math.max(0.8, wide * (1 - 0.08 * k)), tall * (1 - 0.08 * k), tilt, 0.4 + k * 0.3, Math.PI * 1.6);
      ctx.stroke();
    }
  }
  ctx.rotate(tilt);
  // what is written in it
  if (flat) {
    const a = 0.5 + 0.28 * Math.sin(t * 2.1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, `rgba(255,226,150,${0.62 * a})`);
    g.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, wide, tall, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(150,104,40,${0.5 + 0.4 * a})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (const y of [-1.7, -0.5, 0.8]) {
      ctx.moveTo(-2, y);
      ctx.lineTo(2, y);
    }
    ctx.moveTo(0, -2.4);
    ctx.lineTo(0, 2.2);
    ctx.stroke();
  }
  // the strands, each a little off the others
  const turn = m.turn / R;
  const hair = dark ? [[72, 70, 84], [150, 150, 168], [206, 208, 224]] : [[44, 34, 30], [92, 70, 52], [190, 158, 112]];
  for (let k = 0; k < 5; k++) {
    const q = (k - 2) * 0.55;
    const c = hair[k === 2 ? 2 : k % 2];
    ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${k === 2 ? 0.9 : 1})`;
    ctx.lineWidth = k === 2 ? 0.7 : 1.5;
    ctx.beginPath();
    ctx.ellipse(Math.sin(turn + k) * 0.3, Math.cos(turn + k * 1.7) * 0.3, Math.max(0.7, wide - q * (wide / R)), Math.max(0.7, tall - q * (tall / R)), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // where the light catches it, going round with it
  const a = flat ? -2.2 + 0.25 * Math.sin(t * 1.7) : -turn * Math.sign(m.dir[0] || 1);
  ctx.strokeStyle = dark ? 'rgba(232,236,255,0.9)' : 'rgba(255,240,206,0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, wide, tall, 0, a, a + 0.7);
  ctx.stroke();
  ctx.restore();
}
