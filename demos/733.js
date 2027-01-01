import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "733. Flood Fill";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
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

function trace({ image, sr, sc, color }) {
    const grid = typeof image === "string" ? JSON.parse(image) : image.map(row => row.slice());
    if (!Array.isArray(grid) || !grid.every(row => Array.isArray(row) && row.length === grid[0].length && row.every(Number.isInteger))
        || ![sr, sc, color].every(Number.isInteger) || grid[sr]?.[sc] === undefined)
        throw Error("Use a rectangular integer image and a valid starting pixel.");
    const show = playback(), old = grid[sr][sc], queue = [];
    let head = 0;
    const frame = (x, y) => () => {
        const top = Math.max(0, Math.min(x - 2, grid.length - 5));
        const left = Math.max(0, Math.min(y - 2, grid[0].length - 5));
        const rows = grid.slice(top, top + 5).map((row, i) => {
            const cells = row.slice(left, left + 5);
            return ["Row " + (top + i), cells, cells.map((v, j) =>
                top + i === x && left + j === y ? "brass" : v === color ? "teal" : v === old ? "indigo" : "neutral")];
        });
        return [["Columns", grid[0].slice(left, left + 5).map((_, j) => left + j)], ...rows,
            ["Queue", [queue.length - head + " pending"], ["teal"]]];
    };
    if (old === color) return show("COMPLETE", "The starting pixel already has this color.", frame(sr, sc), grid);
    queue.push([sr, sc]);
    grid[sr][sc] = color;
    show("SEED", "Replace " + old + " with " + color + " and enqueue the starting pixel.", frame(sr, sc));
    while (head < queue.length) {
        const [x, y] = queue[head++];
        for (const [r, c] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
            if (grid[r]?.[c] !== old) continue;
            grid[r][c] = color;
            queue.push([r, c]);
        }
        show("EXPAND", "Check four neighbors of (" + x + ", " + y + ").", frame(x, y));
    }
    return show("COMPLETE", queue.length + " pixels recolored.", frame(sr, sc), grid);
}

export default {
    id: 733, title, stageOnly: true,
    subtitle: "Recolor each matching neighbor when it enters the breadth-first queue.",
    fields: [
        {"key":"image","type":"text","label":"Image (JSON)","placeholder":"[[1,1,1],[1,1,0],[1,0,1]]"},
        {"key":"sr","type":"number","label":"Start row","placeholder":"1"},
        {"key":"sc","type":"number","label":"Start column","placeholder":"1"},
        {"key":"color","type":"number","label":"New color","placeholder":"2"}
    ],
    presets: [
        {"name":"Connected","input":{"image":"[[1,1,1],[1,1,0],[1,0,1]]","sr":1,"sc":1,"color":2}},
        {"name":"Diagonal","input":{"image":"[[0,1],[1,0]]","sr":0,"sc":0,"color":3}},
        {"name":"Same color","input":{"image":"[[2,2,1]]","sr":0,"sc":1,"color":2}}
    ],
    randomInput() {
        return { image: JSON.stringify(Array.from({ length: 4 }, () =>
            Array.from({ length: 5 }, () => roll(2)))), sr: roll(4), sc: roll(5), color: 2 };
    },
    code: `class Solution {
public:
    vector<vector<int>> floodFill(vector<vector<int>>& image, int sr, int sc, int newColor) {
        int m = image.size();
        int n = image[0].size();
        int dx[] = {1, -1, 0, 0};
        int dy[] = {0, 0, 1, -1};\x20
        int oc = image[sr][sc];
\x20\x20\x20\x20\x20\x20\x20\x20
        if (oc == newColor)
            return image;
\x20\x20\x20\x20\x20\x20\x20\x20
        queue<pair<int, int>> que;
        que.push({sr, sc});
        image[sr][sc] = newColor;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (que.size())
        {
            int x = que.front().first;
            int y = que.front().second;
            que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < 4; ++i)
            {
                int xx = x + dx[i];
                int yy = y + dy[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (0 <= xx && xx < m && 0 <= yy && yy < n && image[xx][yy] == oc)
                {
                    image[xx][yy] = newColor;
                    que.push({xx, yy});
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return image;
    }
};`.split("\n"),
    trace
};
