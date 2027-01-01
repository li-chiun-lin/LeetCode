import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "928. Minimize Malware Spread II";
const roll = n => Math.floor(Math.random() * n);

function playback(graph, infected) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const { rows, colors } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 300;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                network(svg, width, graph, infected, colors);
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function network(svg, width, graph, infected, colors) {
    const points = graph.map((_, i) => {
        const angle = 2 * Math.PI * i / graph.length;
        return [width / 2 + Math.sin(angle) * 145, 174 - Math.cos(angle) * 98];
    });
    points.forEach(([x1, y1], i) => {
        for (let j = 0; j < i; j++) {
            if (!graph[i][j]) continue;
            const [x2, y2] = points[j];
            svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.neutral.border, "stroke-width": 2 }));
        }
    });
    points.forEach(([x, y], i) => {
        if (infected.has(i)) svg.appendChild(svgEl("circle", {
            cx: x, cy: y, r: 23, fill: "none", stroke: TONES.crimson.fg, "stroke-width": 2
        }));
        drawPill(svg, x, y, 36, 36, i, { ...TONES[colors[i]], fontSize: 16 });
    });
}

function trace({ graph, initial }) {
    const g = JSON.parse(graph);
    if (!Array.isArray(g) || !g.length || !g.every((row, i) => Array.isArray(row) && row.length === g.length &&
        row.every((v, j) => (v === 0 || v === 1) && v === g[j]?.[i])))
        throw Error("Enter a symmetric binary matrix.");
    const infected = new Set([...initial].sort((a, b) => a - b));
    if (!infected.size || [...infected].some(i => !Number.isInteger(i) || !g[i])) throw Error("Check the infected indices.");
    const show = playback(g, infected), n = g.length;
    let best = Math.min(...infected);
    const parent = g.map((_, i) => i), clean = parent.filter(i => !infected.has(i));
    const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    const area = Array(n).fill(0), count = Array(n).fill(0), reach = new Map();
    let max = -1;
    const build = (source, score) => {
        const roots = [...new Set(clean.map(find))].slice(0, 6);
        const colors = g.map((_, i) => {
            if (infected.has(i)) return i === source ? "brass" : "neutral";
            const root = find(i);
            if (source == null) return ["teal", "indigo", "emerald", "brass", "crimson"][roots.indexOf(root)] ?? "neutral";
            return reach.get(source)?.has(root) ? count[root] === 1 ? "teal" : "crimson" : "neutral";
        });
        const rows = roots.length ? [
            ["Root", roots, roots.map(r => colors[r])],
            ["Size", roots.map(r => area[r])],
            ["Sources", roots.map(r => count[r])]
        ] : [["Clean", ["∅"]]];
        if (score != null) rows.push(["Saved", [source + " → " + score, "best " + best], ["teal", "emerald"]]);
        return { colors, rows };
    };
    for (const i of clean)
        for (const j of clean)
            if (i !== j && g[i][j]) parent[find(i)] = find(j);
    for (const i of clean) area[find(i)]++;
    show("UNION", "Join clean neighbors. Red rings mark sources.", build);
    for (const i of infected) {
        const roots = new Set();
        for (const j of clean) if (g[i][j]) roots.add(find(j));
        reach.set(i, roots);
        for (const root of roots) count[root]++;
        show("CONTACT", "Count source " + i + " once per adjacent group.", () => build(i));
    }
    for (const [i, roots] of reach) {
        let saved = 0;
        for (const root of roots) if (count[root] === 1) saved += area[root];
        if (max < saved) {
            max = saved;
            best = i;
        }
        show("SCORE", "Only teal groups depend solely on node " + i + ".", () => build(i, saved));
    }
    return show("COMPLETE", "Remove node " + best + " and its edges.", () => build(best, max), best);
}

export default {
    id: 928, title, stageOnly: true,
    subtitle: "Join clean neighbors and count components reached by exactly one source.",
    fields: [
        {"key":"graph","type":"text","label":"Adjacency matrix (JSON)","placeholder":"[[1,1,0,0],[1,1,1,0],[0,1,1,1],[0,0,1,1]]"},
        {"key":"initial","type":"array","label":"Initially infected nodes","placeholder":"1,0"}
    ],
    presets: [
        {"name":"Bridge","input":{"graph":"[[1,1,0,0],[1,1,1,0],[0,1,1,1],[0,0,1,1]]","initial":[1,0]}},
        {"name":"Larger island","input":{"graph":"[[1,0,0,0],[0,1,1,0],[0,1,1,1],[0,0,1,1]]","initial":[0,2]}},
        {"name":"Shared neighbor","input":{"graph":"[[1,1,0],[1,1,1],[0,1,1]]","initial":[2,0]}}
    ],
    randomInput() {
        const n = 3 + roll(4);
        const graph = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Number(i === j)));
        for (let i = 1; i < n; i++)
            for (let j = 0; j < i; j++) graph[i][j] = graph[j][i] = Number(roll(3) === 0);
        const first = roll(n);
        return { graph: JSON.stringify(graph), initial: [first, (first + 1 + roll(n - 1)) % n] };
    },
    code: `class Solution {
public:
    int minMalwareSpread(vector<vector<int>>& graph, vector<int>& initial) {
        int n = size(graph);
        vector<int> g(n);
        iota(begin(g), end(g), 0);

        function<int(int)> find = [&](int x)
        {
            return x != g[x] ? g[x] = find(g[x]) : x;
        };

        auto join = [&](int x, int y)
        {
            g[find(x)] = find(y);
        };

        vector<int> clean;
        set<int> init(begin(initial), end(initial));

        for (int i = 0; i < n; ++i)
            if (init.count(i) == 0)
                clean.push_back(i);

        for (auto i : clean)
            for (auto j : clean)
                if (i != j && graph[i][j])
                    join(i, j);

        vector<int> area(n);

        for (auto i : clean)
            ++ area[find(i)];

        map<int, set<int>> infect;
        map<int, int> infect_cnt;

        for (auto i : init)
        {
            for (auto j : clean)
                if (graph[i][j])
                    infect[i].insert(find(j));

            for (auto jg : infect[i])
                ++ infect_cnt[jg];
        }

        int ans = *begin(init);
        int max_cnt = -1;

        for (auto& [mal, nodes] : infect)
        {
            int cnt = 0;

            for (auto xg : nodes)
                if (infect_cnt[xg] == 1)
                    cnt += area[xg];

            if (max_cnt < cnt)
            {
                max_cnt = cnt;
                ans = mal;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
    trace
};
