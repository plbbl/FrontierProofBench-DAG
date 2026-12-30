// All edges for small routes. For large ones, aggregate only by topological depth.
function overview() {
  const area = $("map"),
    brief = $("brief"),
    small = route.size <= 80;

  const w = area.clientWidth,
    h = small ? 232 : 145;
  if (!w) return;
  const paper = el("canvas"),
    d = Math.min(devicePixelRatio, 2);
  paper.width = w * d;
  paper.height = h * d;
  paper.style.width = w + "px";
  paper.style.height = h + "px";
  const c = paper.getContext("2d");
  c.scale(d, d);
  area.replaceChildren(paper);
  brief.textContent = small
    ? tr(
        "完整路线 · 从左到右点击节点",
        "Complete route · select any node from left to right",
      )
    : tr(
        "按深度统计节点数 · 点击柱形查看该层任务",
        "Nodes per depth · select a bar to inspect that level",
      );
  const map = new Map(),
    max = Math.max(...levels.map((x) => x.length));
  if (small)
    levels.forEach((arr, j) =>
      arr.forEach((v, k) =>
        map.set(v, [
          25 + ((w - 50) * j) / Math.max(1, levels.length - 1),
          h / 2 + (k - (arr.length - 1) / 2) * Math.min(43, (h - 34) / max),
        ]),
      ),
    );
  if (small) {
    for (let [i, [x, y]] of map)
      for (let p of D[i][2]) {
        let [u, v] = map.get(p);
        c.beginPath();
        c.moveTo(u, v);
        c.bezierCurveTo((x + u) / 2, v, (x + u) / 2, y, x, y);
        c.strokeStyle = i === current || p === current ? "#a4f8d3" : "#375953";
        c.lineWidth = i === current || p === current ? 2 : 1;
        c.stroke();
      }
    for (let [i, [x, y]] of map) {
      let n = el("button", "", "point");
      n.title = D[i][1];
      n.setAttribute("aria-label", n.title);
      n.style.left = x + "px";
      n.style.top = y + "px";
      n.onclick = () => visit(i);
      if (i === current) n.classList.add("selected");
      if (i === goal) n.classList.add("target");
      area.append(n);
    }
  } else {
    let dx = (w - 24) / levels.length;
    levels.forEach((a, j) => {
      let height = 8 + (h - 32) * Math.sqrt(a.length / max);
      c.fillStyle = j === D[current][3] - 1 ? "#ffbc75" : "#76daba";
      c.fillRect(12 + dx * j, h - 12 - height, Math.max(0.8, dx * 0.8), height);
    });
    const level = (e) =>
      Math.max(
        0,
        Math.min(levels.length - 1, Math.floor((e.offsetX - 12) / dx)),
      );
    paper.onmousemove = (e) => {
      let j = level(e);
      paper.title =
        tr("深度 ", "Depth ") +
        (j + 1) +
        " · " +
        num(levels[j].length) +
        tr(" 个节点", " nodes");
    };
    paper.onclick = (e) => {
      let a = levels[level(e)];
      visit(a[(a.indexOf(current) + 1) % a.length]);
    };
    paper.style.cursor = "crosshair";
  }
}
