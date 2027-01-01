import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "913. Cat and Mouse";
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
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 294;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                plot(svg, width, scene);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function plot(svg, width, { adj, m, c }) {
    const points = adj.map((_, i) => {
        const angle = 2 * Math.PI * i / adj.length;
        return [width / 2 + Math.sin(angle) * 144, 176 - Math.cos(angle) * 82];
    });
    adj.forEach((row, i) => {
        const [x1, y1] = points[i];
        for (const j of row) {
            if (j <= i) continue;
            const [x2, y2] = points[j];
            svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: TONES.neutral.border, "stroke-width": 2 }));
        }
    });
    points.forEach(([x, y], i) => {
        const tone = i === m && i === c ? "crimson" : i === m ? "teal" : i === c ? "brass" : i ? "neutral" : "emerald";
        drawPill(svg, x, y, 54, 34, i || "Hole", { ...TONES[tone], fontSize: 15 });
    });
}

function trace({ graph }) {
    const adj = typeof graph === "string" ? JSON.parse(graph) : graph;
    const n = adj.length;
    if (!Array.isArray(adj) || n < 3 || n > 50 || !adj.every((row, i) =>
        Array.isArray(row) && row.length && row.every(v => Number.isInteger(v) && v !== i && adj[v]?.includes(i))))
        throw Error("Enter an undirected graph with nodes 0, 1 and 2.");
    const show = playback(), queue = [], names = ["Draw", "Mouse", "Cat"];
    const table = init => adj.map((_, m) => adj.map((_, c) => init(m, c)));
    const color = table(() => [0, 0, 0]);
    const degree = table((m, c) => [0, adj[m].length, adj[c].length - Number(adj[c].includes(0))]);
    let head = 0;
    function resolve(m, c, t, winner) {
        color[m][c][t] = winner;
        queue.push([m, c, t, winner]);
    }
    for (let i = 0; i < n; i++) {
        for (let t = 1; t <= 2; t++) {
            resolve(0, i, t, 1);
            if (i > 0) resolve(i, i, t, 2);
        }
    }
    function frame(phase, note, m, c, t, result) {
        const winner = color[m][c][t];
        return show(phase, note, () => ({
            scene: { adj, m, c },
            rows: [
                ["Position", ["Mouse " + m, "Cat " + c], ["teal", "brass"], 110],
                ["To move", [names[t], "Degree " + degree[m][c][t]], [], 110],
                ["Winner", [winner || result !== undefined ? names[winner] : "Open", "Queue " + (queue.length - head)],
                    [["neutral", "teal", "brass"][winner], "indigo"], 110]
            ]
        }), result);
    }
    frame("SEED", "Queue all escapes and captures for both turns.", 1, 2, 1);
    while (head < queue.length) {
        const [m, c, t, winner] = queue[head++];
        const turn = 3 - t;
        for (const v of adj[t === 2 ? m : c]) {
            if (t === 1 && v === 0) continue;
            const a = t === 2 ? v : m, b = t === 2 ? c : v;
            if (color[a][b][turn]) continue;
            if (turn === winner) {
                resolve(a, b, turn, winner);
                frame("WINNING MOVE", names[turn] + " can force a win via (" + m + ", " + c + ").", a, b, turn);
            } else if (--degree[a][b][turn] === 0) {
                resolve(a, b, turn, 3 - turn);
                frame("FORCED LOSS", "Every legal move gives the opponent a win.", a, b, turn);
            } else {
                frame("ELIMINATE", "Remove losing move to (" + m + ", " + c + ").", a, b, turn);
            }
        }
    }
    const result = color[1][2][1];
    return frame("COMPLETE", "Initial position · " + names[result] + " (" + result + ")", 1, 2, 1, result);
}

export default {
    id: 913, title, stageOnly: true,
    subtitle: "Propagate forced wins backward. A position still unresolved after the queue empties is a draw.",
    fields: [
        {"key":"graph","type":"text","label":"Adjacency lists (JSON)","placeholder":"[[2,5],[3],[0,4,5],[1,4,5],[2,3],[0,2,3]]"}
    ],
    presets: [
        {"name":"Draw","input":{"graph":"[[2,5],[3],[0,4,5],[1,4,5],[2,3],[0,2,3]]"}},
        {"name":"Escape","input":{"graph":"[[1,3],[0],[3],[0,2]]"}},
        {"name":"Capture","input":{"graph":"[[3],[2],[1,3],[0,2]]"}}
    ],
    randomInput() {
        const n = 4 + roll(3), graph = Array.from({ length: n }, () => []);
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                if ((i === 0 && j === n - 1) || (i > 0 && j === i + 1) || roll(4) === 0) {
                    graph[i].push(j);
                    graph[j].push(i);
                }
            }
        }
        return { graph: JSON.stringify(graph) };
    },
    code: `class Solution {
    vector<tuple<int, int, int>> parent(vector<vector<int>>& adj, int m, int c, int t)
    {
        vector<tuple<int, int, int>> ans;

        if (t == 2)
        {
            for (auto v : adj[m])
                ans.push_back({v, c, 3 - t});
        }
        else
        {
            for (auto v : adj[c])
                if (v > 0)
                    ans.push_back({m, v, 3 - t});
        }

        return ans;
    }

public:
    int catMouseGame(vector<vector<int>>& graph) {
        int n = size(graph);
        const int DRAW = 0, MOUSE = 1, CAT = 2;

        vector<vector<vector<int>>>\x20
            color(50,\x20
                vector<vector<int>>(50,\x20
                vector<int>(3))),\x20
            degree(50,\x20
                vector<vector<int>>(50,\x20
                vector<int>(3)));

        for (int m = 0; m < n; ++m)
            for (int c = 0; c < n; ++c)
            {
                degree[m][c][1] = size(graph[m]);
                degree[m][c][2] = size(graph[c]);

                for (int x : graph[c])
                    if (x == 0)
                    {
                        -- degree[m][c][2];
                        break;
                    }
            }

        queue<tuple<int, int, int, int>> que;

        for (int i = 0; i < n; ++i)
            for (int t = 1; t <= 2; ++t)
            {
                color[0][i][t] = MOUSE;
                que.push({0, i, t, MOUSE});

                if (i > 0)
                {
                    color[i][i][t] = CAT;
                    que.push({i, i, t, CAT});
                }
            }

        while (size(que))
        {
            auto [i, j, t, c] = que.front();
            que.pop();

            for (auto [i2, j2, t2] : parent(graph, i, j, t))
            {
                if (color[i2][j2][t2] != DRAW)
                    continue;

                if (t2 == c)
                {
                    color[i2][j2][t2] = c;
                    que.push({i2, j2, t2, c});
                }
                else if (-- degree[i2][j2][t2] == 0)
                {
                    color[i2][j2][t2] = 3 - t2;
                    que.push({i2, j2, t2, 3 - t2});
                }
            }
        }

        return color[1][2][1];
    }
};`.split("\n"),
    trace
};
