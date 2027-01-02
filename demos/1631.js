import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1631. Path With Minimum Effort";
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

function trace({ heights }) {
    const grid = typeof heights === "string" ? JSON.parse(heights) : heights;
    const m = grid.length, n = grid[0]?.length;
    if (!n || grid.some(row => row.length !== n || !row.every(Number.isInteger)))
        throw Error("Enter a rectangular integer grid.");
    const show = playback("Minimax Dijkstra");
    const dst = grid.map(row => row.map(() => Infinity));
    const pq = [[0, 0, 0]], d = [0, 1, 0, -1, 0];
    const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    dst[0][0] = 0;
    let i = 0, j = 0, w, target;
    function build() {
        const colors = (r, c) => r === i && c === j ? "brass" : target === r * n + c ? "emerald" : "neutral";
        return [
            ...grid.map((row, r) => ["Height " + r, row, row.map((_, c) => colors(r, c))]),
            ...dst.map((row, r) => ["Effort " + r, row.map(x => x === Infinity ? "∞" : x),
                row.map((_, c) => colors(r, c))]),
            ["Next up", [...pq].sort(compare).slice(0, 3).map(([cost, x, y]) => cost + " @ " + x + "," + y), "teal"]
        ];
    }
    while (pq.length) {
        pq.sort(compare);
        [w, i, j] = pq.shift();
        target = -1;
        if (w > dst[i][j]) {
            show("SKIP", "A cheaper route already reaches this cell.", build);
            continue;
        }
        if (i === m - 1 && j === n - 1) return show("COMPLETE", "Minimum effort = " + w, build, w);
        show("POP", "Expand (" + i + ", " + j + ") at effort " + w + ".", build);
        for (let k = 0; k < 4; k++) {
            const x = i + d[k], y = j + d[k + 1];
            if (x < 0 || x >= m || y < 0 || y >= n) continue;
            const jump = Math.abs(grid[i][j] - grid[x][y]);
            const cost = Math.max(w, jump);
            if (cost < dst[x][y]) {
                dst[x][y] = cost;
                pq.push([cost, x, y]);
                target = x * n + y;
                show("RELAX", "max(" + w + ", " + jump + ") = " + cost, build);
            }
        }
    }
    return show("COMPLETE", "Return zero.", build, 0);
}

export default {
    id: 1631, title, stageOnly: true,
    subtitle: "Pop the lowest effort first. A route costs as much as its steepest step.",
    fields: [
        {"key":"heights","type":"text","label":"Heights (JSON)","placeholder":"[[1,2,2],[3,8,2],[5,3,5]]"}
    ],
    presets: [
        {"name":"Detour","input":{"heights":"[[1,2,2],[3,8,2],[5,3,5]]"}},
        {"name":"Flat route","input":{"heights":"[[1,9,1],[1,1,1]]"}},
        {"name":"One cell","input":{"heights":"[[7]]"}}
    ],
    randomInput() {
        return { heights: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => 1 + roll(9)))) };
    },
    code: `class Solution {
public:
    int minimumEffortPath(vector<vector<int>>& heights) {
        int m = heights.size();
        int n = heights[0].size();
        int d[] = {0, 1, 0, -1, 0};

        vector<vector<int>> dst(m, vector<int>(n, INT_MAX));

        priority_queue<
            vector<int>,
            vector<vector<int>>,
            greater<vector<int>>
        > pq;

        pq.push({0, 0, 0});
        dst[0][0] = 0;

        while (pq.size())
        {
            int w = pq.top()[0];
            int i = pq.top()[1];
            int j = pq.top()[2];
            pq.pop();

            if (w > dst[i][j])
                continue;

            if (i == m - 1 && j == n - 1)
                return w;

            for (int k = 0; k < 4; ++k)
            {
                int ii = i + d[k];
                int jj = j + d[k + 1];

                if (0 <= ii && ii < m && 0 <= jj && jj < n)
                {
                    int ww = max(w, abs(heights[i][j] - heights[ii][jj]));
                    if (dst[ii][jj] > ww)
                    {
                        dst[ii][jj] = ww;
                        pq.push({ww, ii, jj});
                    }
                }
            }
        }

        return 0;
    }
};`.split("\n"),
    trace
};
