import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "886. Possible Bipartition";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 306;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? (result ? "emerald" : "crimson") : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                plot(svg, width, scene);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? (result ? TONES.emerald : TONES.crimson) : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, { nodes, links, active }) {
    const points = new Map(nodes.map(([id], i) => {
        const angle = 2 * Math.PI * i / nodes.length - Math.PI / 2;
        return [id, [width / 2 + Math.cos(angle) * Math.min(260, width / 3), 188 + 92 * Math.sin(angle)]];
    }));
    for (const [a, b] of links) {
        if (!points.has(a) || !points.has(b)) continue;
        const [x1, y1] = points.get(a), [x2, y2] = points.get(b);
        const focus = active.includes(a) && active.includes(b);
        svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: focus ? TONES.brass.border : TONES.neutral.border,
            "stroke-width": focus ? 4 : 2 }));
    }
    for (const [id, color] of nodes) {
        const [x, y] = points.get(id);
        drawPill(svg, x, y, 50, 32, id, { ...TONES[color], fontSize: 15, strokeWidth: active.includes(id) ? 4 : 1 });
    }
}

function trace({ n, dislikes }) {
    const links = JSON.parse(dislikes), show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 2000 || !Array.isArray(links) ||
        !links.every(e => Array.isArray(e) && e.length === 2 && e.every(Number.isInteger) &&
            e[0] >= 1 && e[0] < e[1] && e[1] <= n)) throw Error("Use pairs with 1 ≤ a < b ≤ n.");
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const [u, v] of links) {
        adj[u].push(v);
        adj[v].push(u);
    }
    const color = Array(n + 1).fill(0), queue = [];
    let head = 0;
    function build(active = []) {
        const ids = [...new Set([...active, ...color.keys()])].filter(Boolean).slice(0, 9).sort((a, b) => a - b);
        const nodes = ids.map(i => [i, ["neutral", "teal", "indigo"][color[i]]]);
        const group = k => color.flatMap((v, i) => i && v === k ? [i] : []).join(" · ") || "∅";
        return { scene: { nodes, links: links.filter(([a, b]) => ids.includes(a) && ids.includes(b)), active }, rows: [
            ["Group 1", [group(1)], ["teal"]], ["Group 2", [group(2)], ["indigo"]],
            [active.length ? "Edge" : "Queue", active.length ? active : queue.slice(head, head + 4), ["brass", "brass"]]
        ] };
    }
    // Match the source loop, including the unused vertex zero.
    for (let i = 0; i < n; i++) {
        if (color[i]) continue;
        queue.push(i);
        color[i] = 1;
        if (i) show("SEED", "Start a component at person " + i + ".", build);
        while (head < queue.length) {
            const u = queue[head++];
            for (const v of adj[u]) {
                if (!color[v]) {
                    color[v] = color[u] === 1 ? 2 : 1;
                    queue.push(v);
                    show("COLOR", "Assign opposite groups and enqueue " + v + ".", () => build([u, v]));
                } else if (color[v] === color[u]) {
                    return show("CONFLICT", u + " and " + v + " share a color · false", () => build([u, v]), false);
                }
            }
        }
    }
    return show("COMPLETE", "All edges cross groups · true", build, true);
}

export default {
    id: 886, title, stageOnly: true,
    subtitle: "Color each component by breadth-first search and stop on a same-color edge.",
    fields: [
        { key: "n", type: "number", label: "People", placeholder: "4" },
        { key: "dislikes", type: "text", label: "Dislike pairs (JSON)", placeholder: "[[1,2],[1,3],[2,4]]" }
    ],
    presets: [
        { name: "Two groups", input: {"n":4,"dislikes":"[[1,2],[1,3],[2,4]]"} },
        { name: "Triangle", input: {"n":3,"dislikes":"[[1,2],[1,3],[2,3]]"} },
        { name: "Separate pairs", input: {"n":6,"dislikes":"[[1,4],[2,3],[5,6]]"} }
    ],
    randomInput() {
        const n = 4 + roll(5), dislikes = [];
        for (let a = 1; a < n; a++)
            for (let b = a + 1; b <= n; b++) if (!roll(3)) dislikes.push([a, b]);
        return { n, dislikes: JSON.stringify(dislikes) };
    },
    code: `class Solution {
public:
    bool possibleBipartition(int n, vector<vector<int>>& dislikes) {
        vector<vector<int>> adj(n + 1);
        vector<int> visited(n + 1);
        queue<int> que;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &e : dislikes)
        {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (visited[i])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            que.push(i);
            visited[i] = 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (que.size())
            {
                int u = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                for (int v : adj[u])
                {
                    if (visited[v] == 0)
                    {
                        visited[v] = visited[u] == 1 ? 2 : 1;
                        que.push(v);
                    }
                    else if (visited[v] == visited[u])
                        return false;
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace
};
