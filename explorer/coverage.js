// Status reflects inclusion in the local Full release, independent of model scores.
const renderCoverage = (() => {
  const { oai, anth, results, projects } = window.upstream;
  const oa = "https://github.com/openai/math/blob/" + oai + "/lean/",
    an = "https://github.com/anthropics/formal-math/tree/" + anth;
  const names = new Set(results.map((x) => x[1]));
  const indices = (project) =>
    R.map((r, i) => i).filter((i) => R[i].project === project);
  const ai = indices("OpenAI"),
    other = indices("Anthropic"),
    bridges = indices("Bridges");
  const tracks = {
    eth: "ETH",
    zeta23: "Zeta23",
    "isp-hilbert-spaces": "ISP-Hilbert",
  };
  const pretty = (x) =>
    x.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replaceAll("_", " ");
  const byRoute = (i) => ({
    title: pretty(
      R[i].name
        .split(".")
        .filter((s) => s !== "statement")
        .pop(),
    ),
    name: R[i].name,
    ids: [i],
    group: R[i].track,
  });
  const groups = [
    results.map(([group, name, file]) => ({
      name,
      group,
      title: pretty(group),
      url: oa + file,
      ids: ai.filter((i) => R[i].name === name),
    })),
    ai.filter((i) => !names.has(R[i].name)).map(byRoute),
    projects.map((group) => ({
      title: tracks[group] || group,
      name: group,
      group,
      url: an + "/" + group,
      ids: other.filter((i) => R[i].track === tracks[group]),
    })),
    bridges.map(byRoute),
  ];
  const fold = (s) => s.toLowerCase().replace(/[\s_.-]/g, "");
  groups.forEach((list) => {
    list.forEach(
      (x) =>
        (x.key = fold(
          [x.title, x.group, x.name, ...x.ids.map((i) => R[i].name)].join(" "),
        )),
    );
    list.sort(
      (a, b) =>
        Number(!!b.ids.length) - Number(!!a.ids.length) ||
        (R[b.ids[0]]?.size || 0) - (R[a.ids[0]]?.size || 0) ||
        a.title.localeCompare(b.title),
    );
  });
  let source = 0,
    status = 0,
    chosen = null;
  const tabs = (box, items, selected, cb) => {
    box.replaceChildren(
      ...items.map((title, i) => {
        const b = button(title, () => cb(i));
        b.setAttribute("aria-pressed", i === selected);
        return b;
      }),
    );
  };
  const ready = (x) => x.ids.length > 0;
  const summary = (list) => list.filter(ready).length + " / " + list.length;
  function detail(x) {
    const d = $("candidate");
    d.replaceChildren();
    if (!x) {
      d.append(
        el(
          "p",
          tr("没有匹配项，试试其他关键词。", "No matches. Try another search."),
        ),
      );
      return;
    }
    const state = ready(x) ? tr("已收录", "IN FULL") : tr("待接入", "PENDING");
    d.append(
      el("small", state, ready(x) ? "included" : "pending"),
      el("h3", x.title),
    );
    if (source === 0 || !ready(x)) d.append(el("code", x.name));
    for (const i of x.ids) {
      const r = R[i],
        b = button("", () => choose(i));
      b.append(
        el(
          "span",
          source === 0
            ? [r.core, r.track, r.rev.slice(0, 10)].filter(Boolean).join(" · ")
            : r.name,
        ),
        el(
          "strong",
          num(r.size) + tr(" 个任务 · 打开路线 →", " tasks · Open route →"),
        ),
      );
      d.append(b);
    }
    if (!ready(x))
      d.append(
        el(
          "p",
          tr(
            "当前 Full 尚未收录对应路线。",
            "No matching route in this Full snapshot.",
          ),
        ),
      );
    if (x.url) d.append(link(tr("查看上游源码", "Upstream source"), x.url));
  }
  function list() {
    const box = $("candidates"),
      q = fold($("coverageQuery").value),
      all = groups[source],
      n = all.filter(ready).length;
    tabs(
      $("statuses"),
      [
        tr("全部 ", "All ") + all.length,
        tr("已收录 ", "In Full ") + n,
        ...(source === 0 || source === 2
          ? [tr("待接入 ", "Pending ") + (all.length - n)]
          : []),
      ],
      status,
      (i) => {
        status = i;
        chosen = null;
        list();
      },
    );
    const filtered = all.filter(
      (x) => (!status || ready(x) === (status === 1)) && x.key.includes(q),
    );
    if (!filtered.includes(chosen)) chosen = filtered[0];
    box.replaceChildren();
    box.scrollTop = 0;
    for (const x of filtered) {
      const b = button("", () => {
        box
          .querySelector("[aria-pressed=true]")
          ?.setAttribute("aria-pressed", false);
        b.setAttribute("aria-pressed", true);
        chosen = x;
        detail(x);
        if (matchMedia("(max-width:760px)").matches)
          $("candidate").scrollIntoView({ block: "nearest" });
      });
      b.setAttribute("aria-pressed", x === chosen);
      b.title = x.name;
      const text = el("span", x.title);
      if (source === 0) text.append(el("small", x.name.split(".").pop()));
      b.append(
        text,
        el(
          "small",
          ready(x) ? tr("已收录", "In Full") : tr("待接入", "Pending"),
          ready(x) ? "included" : "pending",
        ),
      );
      box.append(b);
      if (x === chosen) box.scrollTop = b.offsetTop;
    }
    detail(chosen);
  }
  return function render() {
    const g = groups[source],
      n = g.filter(ready).length;
    tabs(
      $("sources"),
      [
        "OpenAI Math  " + summary(groups[0]),
        tr("OpenAI 其他路线  ", "Other OpenAI routes  ") + groups[1].length,
        "Anthropic  " + summary(groups[2]),
        tr("社区  ", "Community  ") + groups[3].length,
      ],
      source,
      (i) => {
        source = i;
        status = 0;
        chosen = null;
        $("coverageQuery").value = "";
        render();
      },
    );
    const versionCount = g.reduce((sum, x) => sum + x.ids.length, 0);
    const captions = [
      tr(
        `${n} 个主结果对应 ${versionCount} 条路线。按完整声明名匹配，同名不同版本只计一次。`,
        `${n} main results match ${versionCount} routes. Each qualified declaration name counts once across revisions.`,
      ),
      tr(
        "这些路线包含张量等分支的中间引理，单独列出，不计入主结果。",
        "Additional routes include intermediate tensor lemmas and are counted separately from main results.",
      ),
      tr(
        "每个目录代表一个项目。至少一条路线进入 Full 即标为已收录，未必覆盖整个项目。",
        "A project is included when Full has at least one route from its directory. Coverage can be partial.",
      ),
      tr(
        "当前收录的社区路线来自 Levent Bridges。",
        "Community routes currently included from Levent Bridges.",
      ),
    ];
    const line = $("sourceLine"),
      meter = $("meter");
    line.replaceChildren(el("span", captions[source]));
    meter.hidden = source === 1 || source === 3;
    meter.replaceChildren();
    if (!meter.hidden) {
      line.append(el("strong", Math.round((100 * n) / g.length) + "%"));
      meter.style.setProperty("--count", g.length);
      const cut = (100 * n) / g.length + "%";
      meter.style.setProperty("--cut", cut);
    }
    const query = $("coverageQuery");
    query.placeholder = tr(
      "搜索项目、定理或声明…",
      "Search projects or declarations…",
    );
    query.setAttribute("aria-label", query.placeholder);
    query.oninput = () => {
      chosen = null;
      list();
    };
    $("coverageFoot").replaceChildren(
      el(
        "span",
        tr(
          "上游快照 · 待接入仅表示当前 Full 未收录",
          "Source snapshots · Pending means absent from this Full release",
        ),
      ),
      link("OpenAI " + oai.slice(0, 8), oa + "formalization.yaml"),
      link("Anthropic " + anth.slice(0, 8), an),
    );
    list();
  };
})();
