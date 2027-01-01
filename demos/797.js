import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, drawArrowSegment } from "../site/atelier_svg.js";

const title = "797. All Paths From Source to Target";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 526;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function plot(svg, width, { g, path, count, last }, pill) {
    const points = g.map((_, i) => {
        const angle = Math.PI * (1 + 2 * i / g.length);
        return [width / 2 + Math.min(230, width / 3) * Math.cos(angle), 208 + 112 * Math.sin(angle)];
    });
    const edges = g.flatMap((row, i) => row.map(j => [i, j, path.includes(i) && path[path.indexOf(i) + 1] === j]));
    for (const [i, j, active] of edges.sort((a, b) => a[2] - b[2])) {
        const [x, y] = points[i], [u, v] = points[j];
        const angle = Math.atan2(v - y, u - x);
        drawArrowSegment(svg, [x, y], [u - 19 * Math.cos(angle), v - 19 * Math.sin(angle)],
            active ? TONES.teal.fg : TONES.neutral.border, { width: active ? 3 : 1.4 });
    }
    points.forEach(([x, y], i) => pill(x, y, 36, i, path.at(-1) === i ? "brass" :
        path.includes(i) ? "teal" : i === g.length - 1 ? "emerald" : "neutral"));
    pill(width / 2, 370, width - 64, "Stack  " + (path.join("→") || "∅"), "teal");
    pill(width / 2, 416, width - 64, "Saved " + count + "  " + (last?.join("→") || "∅"), "emerald");
}

function trace({ graph }) {
    const g = typeof graph === "string" ? JSON.parse(graph) : graph;
    if (!Array.isArray(g) || !g.length || g.length > 15 || !g.every(row =>
        Array.isArray(row) && row.every(v => Number.isInteger(v) && v >= 0 && v < g.length)))
        throw Error("Enter a DAG with at most 15 nodes and valid neighbors.");
    const show = playback(), path = [], paths = [];
    const frame = () => ({ g, path: path.slice(), count: paths.length, last: paths.at(-1) });
    function dfs(v) {
        if (path.includes(v)) throw Error("The graph must be acyclic.");
        path.push(v);
        show("PUSH", "Enter node " + v + ".", frame);
        if (v === g.length - 1) {
            paths.push(path.slice());
            show("SAVE", "Copy the path at the target.", frame);
        } else {
            for (const u of g[v]) dfs(u);
        }
        path.pop();
        show("POP", "Leave node " + v + " and backtrack.", frame);
    }
    dfs(0);
    return show("COMPLETE", "Paths from 0 to " + (g.length - 1) + " · " + paths.length, frame, paths);
}

export default {
    id: 797, title, stageOnly: true,
    subtitle: "Follow outgoing edges in list order. Save a copy at the target and pop each node on return.",
    fields: [
        {"key":"graph","type":"text","label":"DAG adjacency list (JSON)","placeholder":"[[1,2],[3],[3],[]]"}
    ],
    presets: [
        {"name":"Diamond","input":{"graph":"[[1,2],[3],[3],[]]"}},
        {"name":"Cross edges","input":{"graph":"[[4,3,1],[3,2,4],[3],[4],[]]"}},
        {"name":"Dead end","input":{"graph":"[[1],[],[]]"}}
    ],
    randomInput() {
        const n = 4 + roll(4);
        return { graph: JSON.stringify(Array.from({ length: n }, (_, i) =>
            Array.from({ length: n - i - 1 }, (_, j) => i + j + 1).filter(() => roll(2)))) };
    },
    code: `class Solution {
public:
    void dfs(vector<vector<int>>& graph, int from, int target,\x20
            vector<int> &path, vector<vector<int>> &ret)
    {
        path.push_back(from);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (from == target)
            ret.push_back(path);
        else
        {
            for (int u : graph[from])
                dfs(graph, u, target, path, ret);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        path.pop_back();
    }
    vector<vector<int>> allPathsSourceTarget(vector<vector<int>>& graph) {
        vector<vector<int>> ret;
        vector<int> path;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(graph, 0, graph.size() - 1, path, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
