// One point per route. Only exact, non-empty intersections get a chord.
const { routes: R, links: L, bench: B } = window.catalog;
let selected = 0,
  scope = "Full",
  exam = "030",
  hover = -1,
  spots = [],
  anim = 0,
  trails = [];
const byCore = new Map(R.map((r, i) => [r.core, i])),
  matches = R.map(() => []);
for (let [a, b, count] of L) {
  matches[a].push([b, count]);
  matches[b].push([a, count]);
}
matches.forEach((x) => x.sort((a, b) => b[1] - a[1]));
const palette = { OpenAI: "#82f6d0", Anthropic: "#ffc77c", Bridges: "#b8a1ff" };
const short = (r) => r.name.split(".").pop(),
  display = (r) => (r.core ? r.core + " · " : "") + short(r);
function button(txt, func) {
  let b = el("button", txt);
  b.onclick = func;
  return b;
}
function link(txt, url) {
  let b = el("a", txt + " ↗");
  b.href = url;
  b.target = "_blank";
  b.rel = "noopener";
  return b;
}
function openGoal(k) {
  pick(R[k].idx);
  $("atlas").scrollIntoView();
}
function comparePair(a, b) {
  $("first").value = R[a].idx;
  $("second").value = R[b].idx;
  compare();
  $("reuse").scrollIntoView();
}
let surface = "",
  allPaths = [],
  paths = [],
  defaultTrails = [];
function starMap() {
  const canvas = $("orbit"),
    key =
      canvas.clientWidth + "x" + canvas.clientHeight + "@" + devicePixelRatio;
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  if (surface !== key) {
    surface = key;
    buildMap();
    defaultTrails = trails;
    paths = R.map(() => []);
    for (const edge of allPaths) {
      paths[edge.a].push(edge);
      paths[edge.b].push(edge);
    }
  }
  const layer = $("highlight"),
    c = layer.getContext("2d"),
    d = layer.width / canvas.clientWidth;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, layer.width, layer.height);
  canvas.style.opacity = hover < 0 ? "1" : ".37";
  trails = hover < 0 ? defaultTrails : paths[hover];
  if (hover >= 0) {
    c.setTransform(d, 0, 0, d, layer.width * 0.51, layer.height * 0.49);
    const point = spots[hover];
    c.strokeStyle = point.col;
    c.lineWidth = 1.15;
    c.globalAlpha = 0.86;
    c.beginPath();
    for (const { p, q, u, v, s, t } of trails) {
      c.moveTo(p.x, p.y);
      c.bezierCurveTo(u, v, s, t, q.x, q.y);
    }
    c.stroke();
    c.beginPath();
    c.arc(point.x, point.y, 11, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = point.col;
    for (const i of [hover, ...matches[hover].map((pair) => pair[0])]) {
      c.beginPath();
      c.arc(spots[i].x, spots[i].y, 3.6, 0, Math.PI * 2);
      c.fill();
    }
  }
  $("orbitHint").textContent =
    hover < 0
      ? num(R.length) +
        tr(" 条路线 · ", " routes · ") +
        num(L.length) +
        tr(" 对共享前置", " overlapping pairs")
      : display(R[hover]) + " · " + num(R[hover].size);
}
function buildMap() {
  allPaths = [];
  let canvas = $("orbit"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const d = Math.min(devicePixelRatio, 2);
  canvas.width = w * d;
  canvas.height = h * d;
  let c = canvas.getContext("2d");
  c.scale(d, d);
  let cx = w * 0.51,
    cy = h * 0.49,
    tau = Math.PI * 2;
  c.save();
  c.scale(w / 860, h / 650);
  trails = [];
  const fields = renderStreams(c, trails, true);
  c.restore();
  c.translate(cx, cy);
  let seed = 302;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  spots = [];
  // Choose well-separated stars along each stream, in the same coordinates as the particles.
  const used = [];
  ["OpenAI", "Anthropic", "Bridges"].forEach((project, index) => {
    const members = R.map((_, i) => i)
      .filter((i) => R[i].project === project)
      .sort((a, b) => R[b].size - R[a].size);
    const col = palette[project],
      pos = fields[index];
    members.forEach((i, j) => {
      let best = -1,
        x,
        y;
      for (let n = 0; n < (j ? 48 : 1); n++) {
        const [u, v] = pos(
          j ? 0.09 + rand() * 0.83 : 1,
          rand(),
          0.12 + rand() * 0.88,
        );
        if (v < 38 || v > 555 || (u > 528 && v < 122)) continue;
        let dist = Infinity;
        for (const [a, b] of used)
          dist = Math.min(dist, (a - u) ** 2 + (b - v) ** 2);
        if (dist > best) {
          best = dist;
          x = u;
          y = v;
        }
      }
      used.push([x, y]);
      spots[i] = {
        x: (x * w) / 860 - cx,
        y: (y * h) / 650 - cy,
        col,
        terminal: j === 0,
      };
    });
    c.save();
    c.font = (w < 490 ? 10 : 13) + "px Menlo, monospace";
    c.textAlign = "right";
    c.fillStyle = col;
    c.shadowBlur = 6;
    c.shadowColor = "#00110c";
    const label =
      (project === "OpenAI" ? "OpenAI Math" : project) +
      "  " +
      num(members.length);
    const tx = [0.92, 0.92, 0.985][index] * w - cx,
      ty = [0.072, 0.889, 0.635][index] * h - cy;
    c.lineWidth = 4;
    c.strokeStyle = "#061714";
    c.strokeText(label, tx, ty);
    c.fillText(label, tx, ty);
    c.restore();
  });
  for (const [a, b] of L) {
    const p = spots[a],
      q = spots[b],
      dx = q.x - p.x,
      dy = q.y - p.y,
      bend = (rand() - 0.5) * 0.62;
    allPaths.push({
      a,
      b,
      p,
      q,
      u: p.x + dx / 3 - dy * bend,
      v: p.y + dy / 3 + dx * bend,
      s: q.x - dx / 3 - dy * bend,
      t: q.y - dy / 3 + dx * bend,
    });
  }
  for (const [i, { x, y, col }] of spots.entries()) {
    if (spots[i].terminal && !R[i].core) continue;
    const size = (2.5 + 0.42 * Math.log10(R[i].size)) * Math.min(1, w / 530);
    c.beginPath();
    c.arc(x, y, size, 0, tau);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = "#04231f";
    c.lineWidth = 1.2;
    c.stroke();
    c.beginPath();
    c.arc(x, y, size * 0.48, 0, tau);
    c.fillStyle = "white";
    c.fill();
    if (R[i].core) {
      c.beginPath();
      c.arc(x, y, size + 2.6, 0, tau);
      c.strokeStyle = "#041913";
      c.lineWidth = 2.6;
      c.stroke();
      c.strokeStyle = col;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  $("highlight").width = canvas.width;
  $("highlight").height = canvas.height;
  $("flow").width = w;
  $("flow").height = h;
}
function choose(k, scroll = true) {
  selected = k;
  scope = "Full";
  $("filtertext").value = "";
  renderList();
  if (scroll) $("collection").scrollIntoView();
  const row = $("roster").querySelector(".on");
  if (row) $("roster").scrollTop = row.offsetTop - 48;
}
let warmTimer;
function renderList() {
  let tabs = $("filters"),
    box = $("roster"),
    q = $("filtertext").value.toLowerCase().trim();
  tabs.replaceChildren();
  box.replaceChildren();
  let result = [];
  for (let group of ["Full", "OpenAI", "Anthropic", "Bridges", "Core"]) {
    let items = R.map((r, i) => i).filter(
      (i) =>
        group === "Full" ||
        R[i].project === group ||
        (group === "Core" && R[i].core),
    );
    let b = button(group + "  " + items.length, () => {
      scope = group;
      $("filtertext").value = "";
      renderList();
    });
    if (scope === group) {
      b.className = "on";
      result = items;
    }
    tabs.append(b);
  }
  result = result.filter((i) =>
    [R[i].name, R[i].id, R[i].track, R[i].core, R[i].rev]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
  if (!result.length) {
    box.append(el("p", tr("没有匹配的目标。", "No matching goals.")));
    $("routecard").replaceChildren();
    return;
  }
  if (!result.includes(selected)) selected = result[0];
  for (let i of result) {
    let r = R[i],
      b = button("", () => {
        selected = i;
        renderList();
      });
    b.onpointerenter = () => {
      clearTimeout(warmTimer);
      warmTimer = setTimeout(() => warmGoal(r.idx), 100);
    };
    b.className = i === selected ? "on" : "";
    let desc = el("span", display(r));
    desc.title = r.name;
    b.append(desc, el("small", num(r.size)));
    b.style.setProperty("--source", palette[r.project]);
    box.append(b);
  }
  let r = R[selected],
    card = $("routecard"),
    neighbors = matches[selected];
  card.replaceChildren(
    el(
      "div",
      r.project + " / " + r.track + " · " + r.rev.slice(0, 10),
      "label",
    ),
    el("h3", r.name),
    el("p", num(r.size) + tr(" 个节点 · 深度 ", " nodes · depth ") + r.depth),
  );
  let act = el("div", "", "actions");
  act.append(
    button(tr("打开证明图 →", "Open proof →"), () => openGoal(selected)),
  );
  if (B.rows.some((x) => "G" + x[0] === r.core))
    act.append(
      button("Bench " + r.core + " ↘", () => {
        exam = r.core.slice(1);
        renderExam();
        $("bench").scrollIntoView();
      }),
    );
  card.append(
    act,
    el(
      "div",
      neighbors.length +
        tr(" 条路线共享前置 · 点选比较", " related routes · compare overlap"),
      "note",
    ),
  );
  let list = el("div", "", "nearby");
  for (let [j, n] of neighbors) {
    let b = button("", () => comparePair(selected, j));
    b.append(el("span", display(R[j])), el("small", num(n)));
    list.append(b);
  }
  if (!neighbors.length)
    list.append(
      el(
        "p",
        tr("当前快照内没有共享节点。", "No shared nodes in this snapshot."),
      ),
    );
  card.append(list);
}
function renderExam() {
  let score = $("score"),
    tiles = $("tiles"),
    problem = $("problem"),
    rows = B.rows,
    base = "https://github.com/plbbl/FrontierProofBench-50/tree/" + B.revision;
  let first = rows.filter((x) => x[3] === "1").length,
    second = rows.filter((x) => x[3] === "2").length;
  score.textContent =
    "GPT-6.3 Astra (max)   ·   " +
    (first + second) +
    " / " +
    rows.length +
    tr(" 题通过", " solved");
  tiles.replaceChildren();
  for (let [id, track, name, turn] of rows) {
    let b = button(id, () => {
      exam = id;
      renderExam();
    });
    b.title = track + " · " + name;
    b.className =
      (turn === "1" ? "hit" : turn === "2" ? "retry" : "miss") +
      (id === exam ? " active" : "");
    tiles.append(b);
  }
  $("legend").textContent =
    tr("绿色 首轮 ", "Mint · first ") +
    first +
    tr("　金色 次轮 ", "   Gold · second ") +
    second +
    tr("　灰色 两轮未过 ", "   Grey · unsolved ") +
    (rows.length - first - second);
  let [id, track, name, turn, hard] = rows.find((x) => x[0] === exam);
  problem.replaceChildren(
    el("div", "Bench-50 / " + track + " / " + id, "label"),
    el("h3", name),
    el(
      "p",
      hard
        ? tr(
            "本轮参评的六个模型均未通过。",
            "None of the six models solved this task in this evaluation.",
          )
        : turn === "–"
          ? tr(
              "Astra 两轮均未通过。",
              "Astra did not solve it in two attempts.",
            )
          : tr("Astra 首次通过的轮次为 ", "Astra first solved it in round ") +
            turn,
    ),
  );
  let actions = el("div", "", "actions");
  actions.append(link(tr("评测原题", "Original task"), base + "/tasks/" + id));
  let i = byCore.get("G" + id);
  if (i != null)
    actions.append(
      button("Core · " + num(R[i].size) + " ↗", () => openGoal(i)),
    );
  else actions.append(el("span", tr("仅评测题", "Benchmark only"), "note"));
  problem.append(
    actions,
    link(tr("成绩来源", "Results"), base + "/results/tasks.md"),
  );
}
function renderCatalog() {
  let m = window.catalog;
  document.title = "FrontierProofBench · Full · " + tr("中文", "EN");
  $("snap").textContent = m.fingerprint;
  $("story").textContent = tr(
    "三束光按来源汇聚。每颗白心亮点都是一条路线，细圈标出 Core。悬停查看共享同版本节点的路线，点击查看证明和前置。",
    "Three streams group routes by source. Each white-centered star is a route. Thin rings mark Core goals. Hover to see routes that share a versioned node. Click to explore the proof.",
  );
  $("filtertext").placeholder = tr(
    "按题号、声明、分包或版本查找",
    "Filter by ID, name, pack or revision",
  );
  $("sourcesBody").replaceChildren(
    ...Object.entries(m.counts).map(([k, n]) => el("p", k + " · " + num(n))),
    el(
      "p",
      tr(
        "另列库存 · Anthropic crypto-notes 有 7 个批次、8,232 个去重节点，单独记录，未计入 Full。",
        "Separate inventory · Anthropic crypto-notes includes 8,232 distinct nodes across seven batches, outside Full.",
      ),
    ),
  );
  let extra = el("div", "", "inventory");
  for (let [label, n] of Object.entries(m.inventory))
    extra.append(el("div", label + " · " + num(n)));
  $("sourcesBody").append(extra);
  let linked = B.rows.filter((x) => byCore.has("G" + x[0])),
    missed = linked.filter((x) => x[3] === "–");
  $("corestat").textContent = tr(
    "在这 " +
      linked.length +
      " 道有 Core 路线的评测题中，Astra 有 " +
      missed.length +
      " 道两轮都没通过。试试从下列题号回到它的前置。",
    "Of the " +
      linked.length +
      " benchmark tasks with Core routes, Astra left " +
      missed.length +
      " unsolved after two attempts. Choose a task below to explore its prerequisites.",
  );
  $("corestat").append(
    el("br"),
    ...missed.map((x) =>
      button("G" + x[0], () => openGoal(byCore.get("G" + x[0]))),
    ),
  );
  $("coreline").textContent =
    "Core   /   " +
    num(m.coreNodes) +
    tr(" 个节点   ·   ", " nodes   ·   ") +
    num(m.coreEdges) +
    tr(" 条前置边", " edges");
  $("coreactions").replaceChildren(
    button(tr("看全部 Core 路线", "Browse Core"), () => {
      scope = "Core";
      $("filtertext").value = "";
      renderList();
      $("collection").scrollIntoView();
    }),
    ...["G012", "G030"].map((x) =>
      button(x + " ↗", () => openGoal(byCore.get(x))),
    ),
    link(
      tr("原版下载", "Core release"),
      "https://github.com/plbbl/FrontierProofBench-DAG/releases/tag/core-v1.0.0",
    ),
  );
  document
    .querySelectorAll(".stats>div")
    .forEach(
      (e, i) =>
        (e.firstChild.textContent = num(
          [m.stats.nodes, m.stats.edges, R.length, m.stats.depth][i],
        )),
    );
  renderList();
  renderExam();
  if (surface) starMap();
}
function attachMap() {
  const canvas = $("orbit");
  function find(e) {
    let x = e.offsetX - canvas.clientWidth * 0.51,
      y = e.offsetY - canvas.clientHeight * 0.49,
      best = e.pointerType === "touch" ? 16 : 9,
      k = -1;
    spots.forEach((p, i) => {
      let d = Math.hypot(p.x - x, p.y - y);
      if (d < best) {
        best = d;
        k = i;
      }
    });
    return k;
  }
  canvas.onpointermove = (e) => {
    let k = find(e);
    if (k !== hover) {
      hover = k;
      canvas.style.cursor = k >= 0 ? "pointer" : "auto";
      cancelAnimationFrame(anim);
      anim = requestAnimationFrame(starMap);
    }
  };
  canvas.onpointerleave = () => {
    hover = -1;
    starMap();
  };
  canvas.onclick = (e) => {
    let i = find(e);
    if (i >= 0) choose(i);
  };
  $("filtertext").oninput = renderList;
  function toggle(pair) {
    $("universe").hidden = pair;
    $("pair").hidden = !pair;
    $("allview").classList.toggle("on", !pair);
    $("pairview").classList.toggle("on", pair);
    if (pair) draw();
    else starMap();
  }
  $("allview").onclick = () => toggle(false);
  $("pairview").onclick = () => toggle(true);
  new ResizeObserver(starMap).observe(canvas);
}
window.addEventListener("DOMContentLoaded", attachMap);
let lastFrame = 0;
function motion(time) {
  const canvas = $("flow");
  if (time - lastFrame >= 15 && canvas.width && !canvas.parentNode.hidden) {
    lastFrame = time;
    const c = canvas.getContext("2d"),
      d = 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(d, 0, 0, d, canvas.width * 0.51, canvas.height * 0.49);
    c.globalCompositeOperation = "lighter";
    if (trails === defaultTrails) {
      c.setTransform(canvas.width / 860, 0, 0, canvas.height / 650, 0, 0);
      paintStreams(c, trails, time);
    } else
      trails.forEach(({ p, q, u, v, s, t }, i) => {
        let z = (i * 0.618 + time / (5800 + (i % 8) * 550)) % 1,
          f = 1 - z;
        let x =
            p.x * f ** 3 + 3 * u * f * f * z + 3 * s * f * z * z + q.x * z ** 3,
          y =
            p.y * f ** 3 + 3 * v * f * f * z + 3 * t * f * z * z + q.y * z ** 3;
        c.globalAlpha = 0.95 * Math.sin(z * Math.PI);
        c.fillStyle = p.col;

        c.beginPath();
        c.arc(x, y, 1.35, 0, Math.PI * 2);
        c.fill();
      });
  }
  if (!$("pair").hidden) paint(time);
  frame = requestAnimationFrame(motion);
}
let visible = false,
  frame = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function syncFrame() {
  cancelAnimationFrame(frame);
  if (visible && !document.hidden && !reduced.matches)
    frame = requestAnimationFrame(motion);
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncFrame();
}).observe(document.querySelector("#heroArt"));
document.addEventListener("visibilitychange", syncFrame);
reduced.addEventListener("change", syncFrame);
