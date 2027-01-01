import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1162. As Far from Land as Possible";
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
        const { rows, data } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 326;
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
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                plot(svg, width, data);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

function plot(svg, width, { distances, distance }) {
    const pitch = Math.min(54, 238 / distances.length);
    const start = width / 2 - pitch * distances.length / 2;
    distances.forEach((row, i) => row.forEach((d, j) => {
        const tone = d >= 0 && d === distance ? TONES.brass : d === 0 ? TONES.teal : TONES.indigo;
        const x = start + j * pitch, y = 198 + start - width / 2 + i * pitch;
        svg.appendChild(svgEl("rect", { x, y, width: pitch * .94, height: pitch * .94,
            rx: pitch * .15, fill: d < 0 ? tone.fill : tone.glow, stroke: tone.border, "stroke-width": Math.min(1, pitch / 10) }));
        if (pitch >= 16) svg.appendChild(svgEl("text", { x: x + pitch * .47, y: y + pitch * .6,
            "text-anchor": "middle", fill: tone.fg, "font-size": pitch * .38 }, d < 0 ? "·" : d));
    }));
}

export function trace({ grid }) {
    const cells = JSON.parse(grid), n = cells.length;
    if (!Array.isArray(cells) || !n || !cells.every(row => Array.isArray(row) &&
        row.length === n && row.every(x => x === 0 || x === 1))) throw Error("Enter a square binary grid.");
    const show = playback(), queue = [];
    const distances = cells.map((row, i) => row.map((land, j) => {
        if (land) queue.push([i, j]);
        return land ? 0 : -1;
    }));
    const land = queue.length;
    let head = 0, distance = -1;
    const build = () => ({
        data: { distances, distance },
        rows: [
            ["Key", ["Land", "Water", "Front"], ["teal", "indigo", "brass"]],
            ["Distance", [distance], ["emerald"]]
        ]
    });
    if (land !== n * n) {
        while (head < queue.length) {
            distance++;
            const end = queue.length;
            show("WAVE " + distance, "Expand from " + (end - head) + " cells at distance " + distance + ".", build);
            while (head < end) {
                const [i, j] = queue[head++];
                for (const [x, y] of [[i,j+1], [i,j-1], [i+1,j], [i-1,j]]) {
                    if (cells[x]?.[y] !== 0) continue;
                    cells[x][y] = 1;
                    distances[x][y] = distance + 1;
                    queue.push([x, y]);
                }
            }
        }
    }
    return show("COMPLETE", distance < 0 ? "Both land and water are required. Return −1."
        : "Farthest water lies " + distance + " steps from land.", build, distance);
}

export default {
    id: 1162, title, stageOnly: true,
    subtitle: "Start at every land cell and expand one Manhattan distance at a time.",
    fields: [
        {"key":"grid","type":"text","label":"Square binary grid (JSON)","placeholder":"[[1,0,1],[0,0,0],[1,0,1]]"}
    ],
    presets: [
        {"name":"Four corners","input":{"grid":"[[1,0,1],[0,0,0],[1,0,1]]"}},
        {"name":"One shore","input":{"grid":"[[1,0,0],[0,0,0],[0,0,0]]"}},
        {"name":"All water","input":{"grid":"[[0,0],[0,0]]"}},
        {"name":"All land","input":{"grid":"[[1,1],[1,1]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => +!roll(4)))) };
    },
    code: `class Solution {
public:
    int maxDistance(vector<vector<int>>& grid) {
        int n = grid.size();
        int dx[] = {0, 0, 1, -1};
        int dy[] = {1, -1, 0, 0};
        queue<pair<int, int>> que;
        int s = 0;
        int c = -1;

        // we start from land
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j])
                    que.push({i, j});

        if (que.size() == n * n)
            return c;

        // extend to water
        while (s = que.size())
        {
            ++ c;

            while (s --)
            {
                int x = que.front().first;
                int y = que.front().second;
                que.pop();

                for (int d = 0; d < 4; ++d)
                {
                    int xx = x + dx[d];
                    int yy = y + dy[d];

                    // if it a land cell, skip
                    if (xx < 0 || n <= xx || yy < 0 || n <= yy || grid[xx][yy])
                        continue;

                    // mark the water cell as land cell to avoid visiting again.
                    grid[xx][yy] = 1;
                    que.push({xx, yy});
                }
            }
        }

        return c;
    }
};`.split("\n"),
    trace
};
