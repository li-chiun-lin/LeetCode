import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "785. Is Graph Bipartite";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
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

function trace(input) {
    const graph = typeof input.graph === "string" ? JSON.parse(input.graph) : input.graph;
    const group = Array(graph.length).fill(0), queue = [], show = playback();
    const rows = (u, v) => {
        const band = (label, ids, color) => [label, ids, ids.map(i => i === u || i === v ? "brass" : color)];
        const members = g => group.flatMap((x, i) => x === g ? [i] : []);
        return [
            ["Edge", v === undefined ? [] : [u + " → " + v], [group[u] === group[v] ? "crimson" : "teal"]],
            band("Group A", members(1), "indigo"), band("Group B", members(2), "teal"),
            band("Queue", queue, "neutral")
        ];
    };
    for (let i = 0; i < graph.length; i++) {
        if (group[i]) continue;
        queue.push(i);
        group[i] = 1;
        show("COMPONENT", "Start a new component at vertex " + i + ".", () => rows(i));
        while (queue.length) {
            const u = queue.shift();
            for (const v of graph[u]) {
                if (group[v] === 0) {
                    group[v] = group[u] === 1 ? 2 : 1;
                    queue.push(v);
                    show("COLOR", "Assign vertex " + v + " to the opposite group.", () => rows(u, v));
                } else if (group[v] === group[u]) {
                    return show("CONFLICT", "Both ends of this edge share a group.", () => rows(u, v), false);
                }
            }
        }
    }
    return show("BIPARTITE", "Every edge crosses between groups.", () => rows(), true);
}

export default {
    id: 785, title, stageOnly: true,
    subtitle: "Color each component by breadth-first search. Equal colors across an edge signal a conflict.",
    fields: [
        {"key":"graph","type":"text","label":"Adjacency list (JSON)","placeholder":"[[1,3],[0,2],[1,3],[0,2]]"}
    ],
    presets: [
        {"name":"Square","input":{"graph":"[[1,3],[0,2],[1,3],[0,2]]"}},
        {"name":"Triangle","input":{"graph":"[[1,2],[0,2],[0,1]]"}},
        {"name":"Disconnected","input":{"graph":"[[],[2],[1],[4],[3]]"}}
    ],
    randomInput() {
        const graph = Array.from({ length: 6 }, () => []);
        for (let i = 0; i < graph.length; i++) {
            for (let j = 0; j < i; j++) {
                if (roll(3) === 0) {
                    graph[i].push(j);
                    graph[j].push(i);
                }
            }
        }
        return { graph: JSON.stringify(graph) };
    },
    code: `class Solution {
public:
    bool isBipartite(vector<vector<int>>& graph) {
        int n = graph.size();
        vector<int> grp(n);
        queue<int> que;

        for (int i = 0; i < n; ++i)
        {
            if (grp[i])
                continue;

            que.push(i);
            grp[i] = 1;

            while (que.size())
            {
                int u = que.front();
                que.pop();

                for (int v : graph[u])
                {
                    if (grp[v] == 0)
                    {
                        grp[v] = grp[u] == 1 ? 2 : 1;
                        que.push(v);
                    }
                    else if (grp[v] == grp[u])
                        return false;
                }
            }
        }

        return true;
    }
};`.split("\n"),
    trace
};
