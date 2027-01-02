import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1568. Minimum Number of Days to Disconnect Island";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Island count") {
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

function readGrid(raw, valid) {
    const grid = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
    if (!Array.isArray(grid) || !grid[0]?.length || !grid.every(row =>
        Array.isArray(row) && row.length === grid[0].length && row.every(valid)))
        throw Error("Enter a rectangular JSON grid with the indicated cell values.");
    return grid;
}

const directions = [[1, 0], [0, -1], [-1, 0], [0, 1]];

function trace({ grid: raw }) {
    const grid = readGrid(raw, x => x === 1 || x === 0);
    if (grid.length > 5 || grid[0].length > 5) throw Error("Use at most five rows and five columns.");
    const show = playback();
    let group, count, removed;
    function countIslands() {
        group = grid.map(row => row.map(() => 0));
        count = 0;
        for (const [i, row] of grid.entries()) {
            for (const [j, cell] of row.entries()) {
                if (!cell || group[i][j]) continue;
                group[i][j] = ++count;
                const queue = [[i, j]];
                while (queue.length) {
                    const [x, y] = queue.shift();
                    for (const [dx, dy] of directions) {
                        const a = x + dx, b = y + dy;
                        if (grid[a]?.[b] && !group[a][b]) {
                            group[a][b] = count;
                            queue.push([a, b]);
                        }
                    }
                }
            }
        }
    }
    const build = () => [
        ...grid.map((row, i) => ["Row " + i, row, row.map((v, j) => removed === i + "," + j ?
            "crimson" : v ? ["teal", "indigo", "brass", "emerald"][(group[i][j] - 1) % 4] : "neutral")]),
        ["Removed", removed ? [removed] : [], "crimson"], ["Islands", [count], "indigo"]
    ];
    countIslands();
    if (count !== 1) return show("ZERO DAYS", "Already disconnected.", build, 0);
    show("BFS", "One island connects all land.", build);
    for (const [i, row] of grid.entries()) {
        for (const [j, cell] of row.entries()) {
            if (!cell) continue;
            removed = i + "," + j;
            row[j] = 0;
            countIslands();
            if (count !== 1) return show("ONE DAY", "Remove " + removed + " to leave " + count + " islands.", build, 1);
            show("TEST", "Still connected. Restore " + removed + ".", build);
            row[j] = 1;
        }
    }
    removed = null;
    countIslands();
    return show("TWO DAYS", "Every single removal leaves one island.", build, 2);
}

export default {
    id: 1568, title, stageOnly: true,
    subtitle: "Count islands by BFS. Try removing each land cell and restore it if one island remains.",
    fields: [
        {"key":"grid","type":"text","label":"Binary grid (JSON, up to 5 by 5)","placeholder":"[[1,1,0],[0,1,1]]"}
    ],
    presets: [
        {"name":"Bridge","input":{"grid":"[[1,1,0],[0,1,1]]"}},
        {"name":"Solid square","input":{"grid":"[[1,1],[1,1]]"}},
        {"name":"Separate","input":{"grid":"[[1,0,1]]"}},
        {"name":"Last cell","input":{"grid":"[[1]]"}},
        {"name":"Water","input":{"grid":"[[0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => roll(4) ? 1 : 0))) };
    },
    code: `class Solution {
    int count(vector<vector<int>>& grid)
    {
        int m = size(grid);
        int n = size(grid[0]);
        int d[] = {1, 0, -1, 0, 1};
        vector<vector<bool>> visited(m, vector<bool>(n));
        int cnt = 0;
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j] && ! visited[i][j])
                {
                    visited[i][j] = true;
                    ++ cnt;
                    queue<pair<int, int>> que;
                    que.push({i, j});
                    while (size(que))
                    {
                        auto [x, y] = que.front();
                        que.pop();
                        for (int k = 0; k < 4; ++k)
                        {
                            int xx = x + d[k];
                            int yy = y + d[k + 1];
                            if (0 <= xx && xx < m && 0 <= yy && yy < n && grid[xx][yy] && ! visited[xx][yy])
                            {
                                visited[xx][yy] = true;
                                que.push({xx, yy});
                            }
                        }
                    }
                }
        return cnt;
    }
public:
    int minDays(vector<vector<int>>& grid) {
        int m = size(grid);
        int n = size(grid[0]);
        if (count(grid) != 1)
            return 0;
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j])
                {
                    grid[i][j] = 0;
                    if (count(grid) != 1)
                        return 1;
                    grid[i][j] = 1;
                }
        return 2;
    }
};`.split("\n"),
    trace
};
