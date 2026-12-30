// Two intertwined streams illustrate shared prerequisites. Exact edges live in the explorer.
const sky = document.querySelector("#sky"),
  ctx = sky.getContext("2d"),
  still = document.querySelector("#skybg");
let sparks = [],
  last = 0;
function draw() {
  if (!sky.clientWidth || !sky.clientHeight) return;
  const w = sky.clientWidth,
    h = sky.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  if (
    still.width === Math.floor(w * d) &&
    still.height === Math.floor(h * d) &&
    sparks.length
  )
    return;
  sky.width = w;
  sky.height = h;
  still.width = w * d;
  still.height = h * d;
  const c = still.getContext("2d");
  c.scale((d * w) / 860, (d * h) / 650);
  sparks = [];
  renderStreams(c, sparks, false);
  paint(0);
}
function renderStreams(c, particles, full) {
  const fields = [];
  let seed = 742;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function dot(x, y, r, col, a) {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function glow(x, y, r, col, a) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "transparent");
    dot(x, y, r, g, a);
  }
  c.globalCompositeOperation = "lighter";
  const mint = "#77ffcf",
    gold = "#ffb36b";
  glow(414, 300, 320, "#086f57", 0.36);
  glow(546, 425, 225, "#69381b", 0.29);
  for (let i = 0; i < 1400; i++)
    dot(
      rand() * 854,
      rand() * 650,
      rand() ** 4 * 1.2 + 0.18,
      mint,
      0.1 + rand() * 0.4,
    );
  for (let b of full ? [-1, 1, 0] : [-1, 1]) {
    const col = b < 0 ? mint : b ? gold : "#b59aff";
    function pos(t, s, k) {
      let a = 6.28 * s + t * 4.8 + b * 0.5,
        r = Math.sin(t * Math.PI) ** 0.8 * k,
        x = 59 + t * (b ? 630 : 724) + Math.cos(a) * 126 * r,
        y =
          317 +
          b * (146 * t ** 2 + 68 * Math.sin(t * 6.28)) * 1.04 +
          Math.sin(a) * (b ? 211 : 84) * r +
          (b ? 0 : 46 * Math.sin(6.28 * t)) -
          35 * Math.sin(t * 3.14);
      return [x, y];
    }
    fields.push(pos);
    for (let j = 0; j < (b ? 195 : 64); j++) {
      let s = rand(),
        k = 0.52 + 0.48 * rand(),
        l = rand();
      c.strokeStyle = col;
      c.lineWidth = 0.48;
      c.globalAlpha = (0.04 + rand() * 0.13) * (full && b >= 0 ? 1.55 : 1);
      c.beginPath();
      for (let i = 0; i <= 100; i++) {
        let t = i / 100;
        let [x, y] = pos(t, s, k);
        c.lineTo(x, y);
      }
      c.stroke();
      for (let i = 0; i < 66; i++) {
        let t = rand(),
          [x, y] = pos(t, s, k),
          v = rand() ** 6,
          jitter = rand() ** 4 * 42;
        x += jitter * (rand() - 0.5);
        y += jitter * (rand() - 0.5);
        dot(
          x,
          y,
          0.35 + v * 1.08,
          col,
          (0.17 + 0.72 * rand()) * Math.min(1, t * 6),
        );
        if (v > 0.975 && t > 0.15) {
          glow(x, y, 8, col, 0.26);
          dot(x, y, 1.25, "#fff", 0.85);
        }
      }
      if (j % 5 === 0) particles.push([pos, s, k, l, col]);
    }
    let graph = [];
    for (let j = 0; j < (b ? 420 : 145); j++) {
      let t = rand(),
        [x, y] = pos(t, rand(), rand());
      graph.push([x, y, t]);
      dot(x, y, 0.6 + rand() ** 3 * 2.2, col, 0.3 + 0.68 * rand());
      for (let [u, v, p] of graph.slice(-110)) {
        if (t > p && Math.hypot(x - u, y - v) < 90) {
          c.globalAlpha = full && b >= 0 ? 0.33 : 0.24;
          c.lineWidth = 0.6;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(u, v);
          c.stroke();
        }
      }
    }
    let [x, y] = pos(1, 0, 0);
    glow(x, y, 72, col, 0.4);
    glow(x, y, 22, col, 0.7);
    dot(x, y, 5, "white", 1);
    for (let r of [12, 23, 43]) {
      c.globalAlpha = 0.45;
      c.lineWidth = 0.65;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 0.65;
    c.beginPath();
    if (!b) continue;
    c.moveTo(x, y + b * 15);
    c.lineTo(x, y + b * 45);
    c.lineTo(594, y + b * 45);
    c.stroke();
  }
  return fields;
}
function paint(t) {
  ctx.clearRect(0, 0, sky.width, sky.height);
  ctx.save();
  ctx.scale(sky.width / 860, sky.height / 650);
  ctx.globalCompositeOperation = "lighter";
  paintStreams(ctx, sparks, t);
  ctx.restore();
}
function paintStreams(ctx, particles, t) {
  for (let [pos, s, k, l, col] of particles) {
    let p = (l + t / 15000) % 1,
      [x, y] = pos(p, s, k);
    ctx.fillStyle = col;
    ctx.globalAlpha = Math.sin(Math.PI * p);
    ctx.beginPath();
    ctx.arc(x, y, 1.65, 0, Math.PI * 2);
    ctx.fill();
  }
}
new ResizeObserver(draw).observe(sky);
