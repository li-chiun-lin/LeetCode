import { createAtelierCanvas, drawAtelierHeader, drawCard, svgEl, fitFontSize, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1293. Shortest Path in a Grid with Obstacles Elimination";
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
        const { rows, cells } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                const pitch = Math.min(54, (width - 60) / cells[0].length, 260 / cells.length);
                let top = 88 + pitch * cells.length;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                cells.forEach((row, i) => row.forEach(([value, color], j) => {
                    const x = width / 2 + (j + 0.5 - row.length / 2) * pitch;
                    const y = 76 + (i + 0.5) * pitch;
                    const tone = TONES[color] ?? TONES.neutral;
                    const size = pitch - 4;
                    drawCard(svg, x - size / 2, y - size / 2, size, size, tone.border, 1.4, tone.fill, 6);
                    svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
                        "dominant-baseline": "central", "font-family": FONT_MONO,
                        "font-size": fitFontSize(value, size - 4, 18, 5) }, value));
                }));
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function matrix(text) {
    const a = JSON.parse(text);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) &&
        row.length && row.length === a[0].length && row.every(Number.isInteger)))
        throw Error("Enter a rectangular matrix of integers.");
    return a;
}

// Keep the active cell visible on large boards.
function board(a, r, c, paint) {
    const top = Math.max(0, Math.min(r - 4, a.length - 8));
    const left = Math.max(0, Math.min(c - 5, a[0].length - 10));
    return a.slice(top, top + 8).map((row, i) =>
        row.slice(left, left + 10).map((v, j) => paint(v, top + i, left + j)));
}

export function trace({ grid, k }) {
    const a = matrix(grid), m = a.length, n = a[0].length;
    if (a.some(row => row.some(v => v !== 0 && v !== 1)) || a[0][0] || a[m - 1][n - 1] ||
        !Number.isInteger(k) || k < 0) throw Error("Use a binary grid with clear endpoints and a nonnegative budget.");
    const show = playback(), d = [0, 1, 0, -1, 0];
    const visited = a.map(row => row.map(() => -1));
    const queue = [[0, 0, k]];
    visited[0][0] = 1;
    let step = 0, head = 0;
    function state(i, j, v) {
        const front = queue.slice(head, head + 4);
        return {
            cells: board(a, i, j, (wall, x, y) => {
                const here = x === i && y === j;
                const tone = here ? "brass" : front.some(([r, c]) => r === x && c === y) ? "teal" :
                    visited[x][y] >= 0 ? "indigo" : wall ? "crimson" : "neutral";
                return [wall ? "×" : x === m - 1 && y === n - 1 ? "G" : "·", tone];
            }),
            rows: [
                ["Distance", [step, "Left " + v], ["indigo", "brass"]],
                ["Queue", front.map(([x, y, b]) => x + "," + y + " (" + b + ")"), front.map(() => "teal")]
            ]
        };
    }
    show("START", "× costs one elimination. G marks the goal.", () => state(0, 0, k));
    while (head < queue.length) {
        let size = queue.length - head;
        while (size--) {
            const [i, j, v] = queue[head++];
            if (i === m - 1 && j === n - 1)
                return show("COMPLETE", "Shortest distance · " + step, () => state(i, j, v), step);
            for (let t = 0; t < 4; t++) {
                const x = i + d[t], y = j + d[t + 1];
                if (x < 0 || x >= m || y < 0 || y >= n) continue;
                const remaining = v - a[x][y];
                if (remaining >= 0 && visited[x][y] < remaining) {
                    visited[x][y] = remaining;
                    queue.push([x, y, remaining]);
                }
            }
            show("EXPAND", "From (" + i + ", " + j + "), queue only improved budgets.", () => state(i, j, v));
        }
        step++;
    }
    return show("COMPLETE", "Queue exhausted. Return −1.", () => {
        const last = state(...queue.at(-1));
        last.rows[0] = ["Distance", [-1], ["crimson"]];
        return last;
    }, -1);
}

export default {
    id: 1293, title, stageOnly: true,
    subtitle: "Explore one distance at a time. Revisit a cell only with more eliminations left.",
    fields: [
        {"key":"grid","type":"text","label":"Binary grid (JSON)","placeholder":"[[0,1,0],[0,1,0],[0,1,0]]"},
        {"key":"k","type":"number","label":"Eliminations","placeholder":"1"}
    ],
    presets: [
        {"name":"Shortcut","input":{"grid":"[[0,1,0],[0,1,0],[0,1,0]]","k":1}},
        {"name":"Blocked","input":{"grid":"[[0,1,1],[1,1,1],[1,1,0]]","k":1}},
        {"name":"Detour","input":{"grid":"[[0,0,0],[1,1,0],[0,0,0],[0,1,1],[0,0,0]]","k":1}}
    ],
    randomInput() {
        const grid = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => roll(2)));
        grid[0][0] = grid[3][4] = 0;
        return { grid: JSON.stringify(grid), k: 1 + roll(3) };
    },
    code: `class Solution {
public:
    int shortestPath(vector<vector<int>>& grid, int k) {
        int d[] = {0, 1, 0, -1, 0};
        int m = grid.size();
        int n = grid[0].size();
        vector<vector<int>> visited(m, vector<int>(n, -1));
        queue<vector<int>> que;
        int s = 0;
        int step = 0;

        que.push({0, 0, k});
        // this is necessary
        visited[0][0] = 1;

        while (s = que.size())
        {
            while (s --)
            {
                int i = que.front()[0];
                int j = que.front()[1];
                int v = que.front()[2];
                que.pop();

                if (i == m - 1 && j == n - 1)
                    return step;

                for (int l = 0; l < 4; ++l)
                {
                    int ii = i + d[l];
                    int jj = j + d[l + 1];

                    if (0 <= ii && ii < m && 0 <= jj && jj < n)
                    {
                        int vv = v - grid[ii][jj];

                        // this is the trick.
                        if (vv >= 0 && visited[ii][jj] < vv)
                        {
                            visited[ii][jj] = vv;
                            que.push({ii, jj, vv});
                        }
                    }
                }
            }

            ++ step;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
