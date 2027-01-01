import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "994. Rotting Oranges";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 168;
                let y = 84 + 324;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);
                plot(svg, width, state);
                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { cells, wave }) {
    const p = Math.min(66, 310 / cells.length, (width - 60) / cells[0].length);
    cells.forEach((row, i) => row.forEach((v, j) => {
        const cx = width / 2 + (j - (row.length - 1) / 2) * p;
        const cy = 235 + (i - (cells.length - 1) / 2) * p;
        const tone = [TONES.neutral, TONES.brass, TONES.crimson][v];
        drawCard(svg, cx - p * .45, cy - p * .45, p * .9, p * .9,
            wave.has(i + "," + j) ? TONES.teal.fg : tone.border, 2, tone.fill, p * .14);
        svg.appendChild(svgEl("circle", { cx, cy, r: p * (v ? .26 : .05), fill: tone.border }));
    }));
}

function trace({ grid }) {
    const cells = JSON.parse(grid);
    if (!Array.isArray(cells) || !cells[0]?.length || !cells.every(row => Array.isArray(row) &&
        row.length === cells[0].length && row.every(v => [0, 1, 2].includes(v))))
        throw Error("Use a rectangular grid of 0, 1 and 2.");
    const show = playback(), queue = [], d = [1, 0, -1, 0, 1];
    let head = 0, time = 0;
    cells.forEach((row, i) => row.forEach((v, j) => {
        if (v === 2) queue.push([i, j]);
    }));
    const build = () => ({ cells, wave: new Set(queue.slice(head).map(String)),
        caption: "Queue layers · " + time, rows: [
            ["Oranges", ["Fresh " + cells.flat().filter(v => v === 1).length,
                "Rotten " + queue.length, "Queued " + (queue.length - head)], ["brass", "crimson", "teal"]]
        ] });
    show("SOURCES", "Teal outlines mark the current wave.", build);
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            const [i, j] = queue[head++];
            for (let k = 0; k < 4; k++) {
                const r = i + d[k], c = j + d[k + 1];
                if (cells[r]?.[c] === 1) {
                    cells[r][c] = 2;
                    queue.push([r, c]);
                }
            }
        }
        time++;
        show("SPREAD", queue.length > end ? "Minute " + time + " · " + (queue.length - end) +
            " newly rotten" : "The last wave adds no new oranges.", build);
    }
    for (const row of cells)
        if (row.includes(1)) return show("COMPLETE", "Fresh oranges remain unreachable → −1", build, -1);
    const result = time ? time - 1 : 0;
    return show("COMPLETE", "Minutes of spread · " + result, build, result);
}

export default {
    id: 994, title, stageOnly: true,
    subtitle: "Spread rot from all sources in simultaneous four-directional waves.",
    fields: [
        { key: "grid", type: "text", label: "Grid (JSON)", placeholder: "[[2,1,1],[1,1,0],[0,1,1]]" }
    ],
    presets: [
        { name: "Four minutes", input: { grid: "[[2,1,1],[1,1,0],[0,1,1]]" } },
        { name: "Isolated fruit", input: { grid: "[[2,1,1],[0,1,1],[1,0,1]]" } },
        { name: "Already rotten", input: { grid: "[[0,2]]" } },
        { name: "Two sources", input: { grid: "[[2,1,1,1,2]]" } }
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 5 }, () =>
            Array.from({ length: 6 }, () => [0, 1, 1, 1, 2][roll(5)]))) };
    },
    code: `class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int size = 0;
        int time = 0;
        int ret = 0;
        queue<pair<int, int>> que;
        int d[] = {1, 0, -1, 0, 1};

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] == 2)
                {
                    grid[i][j] = 2;
                    que.push({i, j});
                }

        while (size = que.size())
        {
            while (size --)
            {
                int i = que.front().first;
                int j = que.front().second;
                que.pop();

                for (int k = 0; k < 4; ++k)
                {
                    int ii = i + d[k];
                    int jj = j + d[k + 1];

                    if (0 <= ii && ii < m && 0 <= jj && jj < n && grid[ii][jj] == 1)
                    {
                        grid[ii][jj] = 2;
                        que.push({ii, jj});
                    }
                }
            }

            ++ time;
        }

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] == 1)
                    return -1;

        return time ? time - 1 : 0;

    }
};`.split("\n"),
    trace
};
