import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1091. Shortest Path in Binary Matrix";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 308;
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
                plot(svg, width, chart);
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

function plot(svg, width, chart) {
    const cols = chart[0].length;
    const p = Math.min(48, (width - 52) / cols, 218 / chart.length);
    chart.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j + .5 - cols / 2) * p;
        const y = 185 + (i + .5 - chart.length / 2) * p;
        const tone = TONES[color];
        drawCard(svg, x - p * .45, y - p * .45, p * .9, p * .9, tone.border, 1, tone.fill, p * .14);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": p * (String(value).length > 2 ? .3 : .43),
            "text-anchor": "middle", "dominant-baseline": "central" }, value));
    }));
}

function trace({ grid }) {
    const a = typeof grid === "string" ? JSON.parse(grid) : structuredClone(grid);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) &&
        row.length === a.length && row.every(v => v === 0 || v === 1))) throw Error("Enter a square binary grid.");
    const show = playback(), n = a.length, queue = [];
    const cells = a.map(row => row.map(v => v ? ["×", "crimson"] : ["·", "neutral"]));
    let head = 0, length = 1, r = 0, c = 0;
    function build() {
        const start = x => Math.max(0, Math.min(x - 4, n - 9));
        return {
            chart: cells.slice(start(r), start(r) + 9).map(row => row.slice(start(c), start(c) + 9)),
            rows: [["Queue", queue.slice(head, head + 5).map(p => p.join(","))],
                ["Cell", [r + "," + c], ["teal"]]]
        };
    }
    const finish = (result, note) => show("COMPLETE", note, build, result);
    if (a[0][0] || a[n - 1][n - 1]) return finish(-1, "Blocked endpoint · return −1");
    cells[0][0] = [1, "brass"];
    if (n === 1) return finish(1, "Start and goal coincide · length 1");
    queue.push([0, 0]);
    a[0][0] = 1;
    show("SEED", "Gold marks queued cells. Numbers show path lengths.", build);
    while (head < queue.length) {
        length++;
        const end = queue.length;
        while (head < end) {
            [r, c] = queue[head++];
            cells[r][c] = [length - 1, "teal"];
            for (let x = -1; x <= 1; x++) {
                for (let y = -1; y <= 1; y++) {
                    const u = r + x, v = c + y;
                    if ((!x && !y) || a[u]?.[v] !== 0) continue;
                    if (u === n - 1 && v === n - 1) {
                        cells[u][v] = [length, "emerald"];
                        return finish(length, "Reached the goal · length " + length);
                    }
                    a[u][v] = 1;
                    queue.push([u, v]);
                    cells[u][v] = [length, "brass"];
                }
            }
            show("EXPAND", "Queue clear neighbors at path length " + length + ".", build);
        }
    }
    return finish(-1, "Queue exhausted · return −1");
}

export default {
    id: 1091, title, stageOnly: true,
    subtitle: "Visit eight neighbors per cell and count path length by queue level.",
    fields: [
        { key: "grid", type: "text", label: "Square binary grid (JSON)", placeholder: "[[0,1],[1,0]]" }
    ],
    presets: [
        { name: "Diagonal", input: { grid: "[[0,1],[1,0]]" } },
        { name: "Detour", input: { grid: "[[0,0,0],[1,1,0],[1,1,0]]" } },
        { name: "Barrier", input: { grid: "[[0,1,0],[1,1,1],[0,0,0]]" } },
        { name: "Single cell", input: { grid: "[[0]]" } }
    ],
    randomInput() {
        const grid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => +!roll(3)));
        grid[0][0] = grid[4][4] = 0;
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
public:
    int shortestPathBinaryMatrix(vector<vector<int>>& grid) {
        int cnt = 1;
        int s = 0;
        int n = grid.size();
        queue<pair<int, int>> que;

        if (grid[0][0] || grid[n - 1][n - 1])
            return -1;

        if (n == 1)
            return 1;

        que.push({0, 0});
        grid[0][0] = 1;

        while (s = que.size())
        {
            ++ cnt;

            while (-- s >= 0)
            {
                int ii = que.front().first;
                int jj = que.front().second;
                que.pop();

                for (int x = -1; x <= 1; ++x)
                    for (int y = -1; y <= 1; ++y)
                    {
                        if (x == 0 && y == 0)
                            continue;

                        int iii = ii + x;
                        int jjj = jj + y;

                        if (iii >= 0 && jjj >= 0 && iii < n && jjj < n &&
                           grid[iii][jjj] == 0 )
                        {
                            if (iii == n - 1 && jjj == n - 1)
                                return cnt;

                            grid[iii][jjj] = 1;
                            que.push({iii, jjj});
                        }
                    }
            }
        }

        return -1;
    }
};`.split("\n"),
    trace
};
