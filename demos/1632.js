import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1632. Rank Transform of a Matrix";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ matrix }) {
    const grid = typeof matrix === "string" ? JSON.parse(matrix) : matrix;
    const m = grid.length, n = grid[0]?.length;
    if (!n || m > 4 || n > 4 || grid.some(row => row.length !== n || !row.every(Number.isInteger)))
        throw Error("Enter a rectangular integer grid up to 4 × 4.");
    const show = playback("Rank components");
    const groups = new Map(), ranks = grid.map(row => row.map(() => "·"));
    grid.forEach((row, i) => row.forEach((v, j) => {
        if (!groups.has(v)) groups.set(v, []);
        groups.get(v).push([i, j]);
    }));
    const row = Array(m).fill(0), col = Array(n).fill(0);
    let active = [], root, parent;
    const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    function build() {
        const colors = grid.map((line, i) => line.map((_, j) =>
            active.some(([x, y]) => x === i && y === j) ? find(i) === root ? "brass" : "teal" : "neutral"));
        return [...grid.map((line, i) => ["Value " + i, line, colors[i]]),
            ...ranks.map((line, i) => ["Rank " + i, line, colors[i]]),
            ["Row max", row, "indigo"], ["Col max", col, "indigo"]];
    }
    for (const v of [...groups.keys()].sort((a, b) => a - b)) {
        active = groups.get(v);
        parent = Array.from({ length: m + n }, (_, k) => k);
        const rank = new Map();
        root = -1;
        for (const [i, j] of active) {
            const x = find(i), y = find(j + m);
            if (x !== y) parent[x] = y;
        }
        show("UNION", "Join rows and columns containing " + v + ".", build);
        for (const [i, j] of active) {
            root = find(i);
            const need = Math.max(row[i], col[j]) + 1;
            rank.set(root, Math.max(rank.get(root) ?? 0, need));
            show("BOUND", "(" + i + "," + j + ") needs " + need + ". Group now needs " + rank.get(root) + ".", build);
        }
        for (const [i, j] of active) ranks[i][j] = row[i] = col[j] = rank.get(find(i));
        root = -1;
        show("ASSIGN", "Write all ranks for value " + v + " together.", build);
    }
    active = [];
    return show("COMPLETE", "Every cell has its minimum rank.", build, ranks);
}

export default {
    id: 1632, title, stageOnly: true,
    subtitle: "Process values in order. Equal cells linked through rows or columns share one rank.",
    fields: [
        {"key":"matrix","type":"text","label":"Matrix (JSON, up to 4 × 4)","placeholder":"[[1,2,2],[3,2,4],[3,5,1]]"}
    ],
    presets: [
        {"name":"Linked ties","input":{"matrix":"[[1,2,2],[3,2,4],[3,5,1]]"}},
        {"name":"Separate ties","input":{"matrix":"[[1,2,3],[3,4,5]]"}},
        {"name":"All equal","input":{"matrix":"[[7,7],[7,7]]"}}
    ],
    randomInput() {
        return { matrix: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => roll(6) - 2))) };
    },
    code: `class Solution {
public:
    vector<vector<int>> matrixRankTransform(vector<vector<int>>& matrix) {
        int m = size(matrix);
        int n = size(matrix[0]);
        vector<int> g(m + n);

        function<int(int)> find = [&](int x) -> int
        {
            return x == g[x] ? x : g[x] = find(g[x]);
        };

        auto join = [&](int x, int y)
        {
            int gx = find(x);
            int gy = find(y);

            if (gx != gy)
                g[gx] = gy;
        };

        map<int, vector<pair<int, int>>> val;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                val[matrix[i][j]].push_back({i, j});

        vector<int> row(m), col(n);

        for (auto& [v, pos] : val)
        {
            map<int, int> rank;
            iota(begin(g), end(g), 0);

            for (auto [i, j] : pos)
                join(i, j + m);

            for (auto [i, j] : pos)
            {
                int r = find(i);
                rank[r] = max(rank[r], max(row[i], col[j]) + 1);
            }

            for (auto [i, j] : pos)
                matrix[i][j] = row[i] = col[j] = rank[find(i)];
        }

        return matrix;
    }
};`.split("\n"),
    trace
};
