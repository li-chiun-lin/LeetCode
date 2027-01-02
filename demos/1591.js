import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1591. Strange Printer II";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function matrix(raw) {
    const rows = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(rows) || !rows.length || !rows.every(row => Array.isArray(row) &&
        row.length && row.length === rows[0].length && row.every(Number.isSafeInteger)))
        throw Error("Enter a rectangular JSON array of integers.");
    return rows.map(row => row.slice());
}

function trace({ targetGrid }) {
    const grid = matrix(targetGrid), m = grid.length, n = grid[0].length;
    if (m > 7 || n > 7 || grid.flat().some(c => c < 1 || c > 60))
        throw Error("Use up to 7 by 7 cells with colors 1 to 60.");
    const show = playback(), boxes = [], adj = [], deg = Array(61).fill(0), queue = [], erased = [];
    grid.forEach((row, i) => row.forEach((c, j) => {
        const b = boxes[c] ??= [i, j, i, j];
        b[0] = Math.min(b[0], i);
        b[1] = Math.min(b[1], j);
        b[2] = Math.max(b[2], i);
        b[3] = Math.max(b[3], j);
        adj[c] ??= new Set();
    }));
    const colors = Object.keys(boxes).map(Number);
    function rows(c) {
        const b = boxes[c];
        return [
            ...grid.map((row, i) => ["Row " + i, row.map(v => v || "·"), row.map((v, j) =>
                !b || i < b[0] || j < b[1] || i > b[2] || j > b[3] ? "neutral" :
                    v && v !== c ? "crimson" : "brass")]),
            ["Color→deg", colors.map(v => v + "→" + deg[v]), colors.map(v => v === c ? "brass" : "neutral")],
            ["Ready", queue, queue.map(() => "teal")],
            ["Erased", erased]
        ];
    }
    for (const c of colors) {
        const [top, left, bottom, right] = boxes[c];
        for (let i = top; i <= bottom; i++)
            for (let j = left; j <= right; j++) {
                const v = grid[i][j];
                if (v !== c && !adj[v].has(c)) {
                    adj[v].add(c);
                    deg[c]++;
                }
            }
        show("BOX " + c, deg[c] + " other colors cover this rectangle.", rows(c));
    }
    for (const c of colors) if (!deg[c]) queue.push(c);
    show("QUEUE", "Start with colors of degree zero.", rows());
    while (queue.length) {
        const u = queue.shift(), [top, left, bottom, right] = boxes[u];
        for (let i = top; i <= bottom; i++)
            for (let j = left; j <= right; j++) {
                if (grid[i][j] && grid[i][j] !== u)
                    return show("BLOCKED", "A different color remains inside.", rows(u), false);
                grid[i][j] = 0;
            }
        erased.push(u);
        for (const v of [...adj[u]].sort((a, b) => a - b))
            if (--deg[v] === 0) queue.push(v);
        show("ERASE " + u, "Clear the box and release its neighbors.", rows(u));
    }
    const ok = grid.every(row => row.every(v => !v));
    return show(ok ? "PRINTABLE" : "CYCLE", ok ? "Print in reverse erasure order." :
        "Colors remain with no exposed rectangle.", rows(), ok);
}

export default {
    id: 1591, title, stageOnly: true,
    subtitle: "Find each color’s bounding rectangle and erase exposed colors in queue order.",
    fields: [
        {"key":"targetGrid","type":"text","label":"Color grid (JSON, colors 1–60)","placeholder":"[[1,1,1],[1,2,1],[1,1,1]]"}
    ],
    presets: [
        {"name":"Nested","input":{"targetGrid":"[[1,1,1],[1,2,1],[1,1,1]]"}},
        {"name":"Cycle","input":{"targetGrid":"[[1,2],[2,1]]"}},
        {"name":"Layers","input":{"targetGrid":"[[1,2,1],[1,2,3],[1,2,3]]"}}
    ],
    randomInput() {
        return { targetGrid: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => 1 + roll(4)))) };
    },
    code: `class Solution {
public:
    bool isPrintable(vector<vector<int>>& targetGrid) {
        int m = size(targetGrid);
        int n = size(targetGrid[0]);
        vector<array<int, 4>> rec(61, {INT_MAX, INT_MAX, INT_MIN, INT_MIN});
        vector<set<int>> adj(61);
        vector<int> deg(61);
        set<int> color;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                int col = targetGrid[i][j];
                rec[col][0] = min(rec[col][0], i);
                rec[col][1] = min(rec[col][1], j);
                rec[col][2] = max(rec[col][2], i);
                rec[col][3] = max(rec[col][3], j);
                color.insert(col);
            }

        for (int c : color)
            for (int i = rec[c][0]; i <= rec[c][2]; ++i)
                for (int j = rec[c][1]; j <= rec[c][3]; ++j)
                    if (targetGrid[i][j] != c && adj[targetGrid[i][j]].count(c) == 0)
                    {
                        adj[targetGrid[i][j]].insert(c);
                        ++ deg[c];
                    }

        queue<int> que;

        for (int c : color)
            if (deg[c] == 0)
                que.push(c);

        while (size(que))
        {
            int u = que.front();
            que.pop();

            for (int i = rec[u][0]; i <= rec[u][2]; ++i)
                for (int j = rec[u][1]; j <= rec[u][3]; ++j)
                {
                    if (targetGrid[i][j] != 0 && targetGrid[i][j] != u)
                        return false;

                    targetGrid[i][j] = 0;
                }

            for (int v : adj[u])
                if (-- deg[v] == 0)
                    que.push(v);
        }

        print(targetGrid);

        for (auto& r : targetGrid)
            for (auto c : r)
                if (c)
                    return false;

        return true;
    }
};`.split("\n"),
    trace
};
