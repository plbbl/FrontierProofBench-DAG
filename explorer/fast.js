// file:// compatible. A route stores only integers grouped by depth.
const { goals: G, tracks: T, block, initial, example } = fpbIndex;
const inFlight = new Map(),
  cache = new Map();
function chunk(key, encoded) {
  inFlight.get(key)?.resolve(encoded);
}
function loadPiece(key) {
  if (cache.has(key)) {
    const item = cache.get(key);
    cache.delete(key);
    cache.set(key, item);
    return item;
  }
  const script = document.createElement("script");
  const task = new Promise((resolve, reject) => {
    inFlight.set(key, { resolve });
    script.src = "chunks/" + key + ".js";
    script.onerror = () => reject(Error("Missing " + key));
    document.head.append(script);
  })
    .then(async (text) => {
      if (key === "names") return text;
      const bytes = Uint8Array.fromBase64
        ? Uint8Array.fromBase64(text)
        : Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
      const stream = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));
      return new Response(stream).json();
    })
    .catch((e) => {
      cache.delete(key);
      throw e;
    })
    .finally(() => {
      script.remove();
      inFlight.delete(key);
    });
  cache.set(key, task);
  if (cache.size > 72) {
    for (let k of cache.keys())
      if (!inFlight.has(k)) {
        cache.delete(k);
        break;
      }
  }
  return task;
}
async function row(i) {
  return (await loadPiece("n" + Math.floor(i / block)))[i % block];
}
const goalIndex = new Map(G.map(([i], k) => [i, k]));
let generation = 0,
  levels = [],
  routeMask = new Uint8Array(catalog.stats.nodes),
  routeMin = 0;
async function navigate(g, i, save = true) {
  const token = ++generation;
  try {
    const change = goal !== g;
    const [groups, node] = await Promise.all([
      change ? loadPiece("r" + g) : levels,
      row(i),
    ]);
    if (token !== generation) return;
    let mask = routeMask,
      min = routeMin;
    if (change) {
      mask = new Uint8Array(catalog.stats.nodes);
      min = mask.length;
      for (let group of groups)
        for (let k of group) {
          mask[k] = 1;
          if (k < min) min = k;
        }
    }
    if (!mask[i]) return;
    const kids = node[6].filter((k) => mask[k]);
    const size = R[goalIndex.get(g)].size;
    const neighbors =
      size <= 80
        ? groups.flat()
        : [...node[2].slice(0, 5), ...kids.slice(0, 5)];
    const rows = await Promise.all(neighbors.map(row));
    if (token !== generation) return;
    if (change) {
      back = [];
      goal = g;
      routeMask = mask;
      routeMin = min;
      levels = groups;
      route = { size, has: (n) => !!routeMask[n] };
    } else if (i !== current && save) back.push(current);
    D = Object.create(null);
    D[i] = node;
    neighbors.forEach((k, j) => (D[k] = rows[j]));
    children = new Map([[i, kids]]);
    current = i;
    pages = [0, 0];
    $("panel").hidden = false;
    $("loading").hidden = true;
    $("goals").value = g;
    show();
  } catch (err) {
    if (token === generation) {
      $("loading").hidden = false;
      $("loading").textContent = err.message;
    }
    throw err;
  }
}
async function pageStep(j, delta) {
  const token = ++generation,
    offset = (pages[j] + delta) * 5;
  const list = (j ? children.get(current) : D[current][2]).slice(
    offset,
    offset + 5,
  );
  const rows = await Promise.all(list.map(row));
  if (token !== generation) return;
  list.forEach((k, i) => (D[k] = rows[i]));
  pages[j] += delta;
  show();
}
function pick(i) {
  return navigate(i, i, false);
}
function visit(i, save = true) {
  return navigate(goal, i, save);
}
async function jump(i) {
  const token = ++generation;
  $("hits").hidden = true;
  $("search").value = "";
  cancelSearch();
  const target = route?.has(i) ? goal : (await row(i))[7];
  if (token !== generation) return;
  await navigate(target, i);
  $("atlas").scrollIntoView();
}
function searchEngine() {
  let names, folded, order;
  self.onmessage = async (e) => {
    if (e.data.pack) {
      const s = e.data.pack;
      const bytes = Uint8Array.fromBase64
        ? Uint8Array.fromBase64(s)
        : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      names = await new Response(
        new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).json();
      folded = names.map(([id, n]) => (n + "\n" + id).toLowerCase());
      order = Uint32Array.from(names.keys()).sort(
        (a, b) => names[a][1].length - names[b][1].length,
      );
      postMessage({ ready: true });
      return;
    }
    let { q, request } = e.data,
      count = 0,
      items = [];
    for (let j = 0; j < order.length; j++) {
      const i = order[j];
      if (!folded[i].includes(q)) continue;
      if (++count <= 40) items.push([i, ...names[i]]);
    }
    postMessage({ request, count, items });
  };
}
let worker,
  ready = false,
  request = 0,
  latest = null,
  delay;
function cancelSearch() {
  clearTimeout(delay);
  request++;
  latest = null;
}
function startSearch() {
  if (worker) return;
  const url = URL.createObjectURL(
    new Blob(["(" + searchEngine.toString() + ")()"], {
      type: "text/javascript",
    }),
  );
  worker = new Worker(url);
  URL.revokeObjectURL(url);
  function error() {
    if (latest)
      $("hits").textContent = tr(
        "搜索索引加载失败",
        "Search index unavailable",
      );
    worker.terminate();
    worker = null;
    ready = false;
  }
  worker.onerror = error;
  worker.onmessage = ({ data }) => {
    if (data.ready) {
      ready = true;
      if (latest) worker.postMessage(latest);
      return;
    }
    if (data.request !== request) return;
    let h = $("hits");
    h.replaceChildren(
      el(
        "div",
        num(data.count) +
          tr(" 条结果，最多显示 40 条", " matches, first 40 shown"),
        "cap",
      ),
    );
    for (let [i, id, n] of data.items)
      h.append(button(n + " · " + id, () => jump(i)));
  };
  loadPiece("names")
    .then((pack) => {
      worker.postMessage({ pack });
      cache.delete("names");
    })
    .catch(error);
}
function search() {
  cancelSearch();
  const q = $("search").value.trim().toLowerCase(),
    h = $("hits");
  h.hidden = !q;
  if (!q) return;
  h.textContent = tr("正在搜索…", "Searching…");
  latest = { request, q };
  startSearch();
  if (ready) worker.postMessage(latest);
}
// Warm the search worker only as the explorer approaches the viewport.
const nearSearch = new IntersectionObserver(
  (entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      nearSearch.disconnect();
      if (window.requestIdleCallback)
        requestIdleCallback(startSearch, { timeout: 800 });
      else setTimeout(startSearch, 80);
    }
  },
  { rootMargin: "900px" },
);
nearSearch.observe(document.getElementById("search"));
function warmGoal(i) {
  Promise.all([loadPiece("r" + i), row(i)])
    .then(([, r]) => Promise.all(r[2].slice(0, 5).map(row)))
    .catch(() => {});
}
