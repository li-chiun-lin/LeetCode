import { TONES, svgEl, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "695. Max Area of Island";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 240;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "695 · Island queue", {...TONES.indigo, fontSize: 15});
                plot(svg, width, state);
                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}

function plot(svg, width, {cells}) {
    const cols = cells[0]?.length || 1;
    const p = Math.min(50, (width - 36) / cols, 220 / cells.length);
    cells.forEach((row,i) => row.forEach((v,j) => {
        const x = width / 2 + (j - cols / 2) * p;
        const y = 190 + (i - cells.length / 2) * p;
        const tone = [TONES.neutral, TONES.indigo, TONES.brass, TONES.teal][v];
        svg.appendChild(svgEl("rect", {x, y, width: p*.92, height: p*.92, rx: p*.16,
            fill: v >= 2 ? tone.border : tone.fill, stroke: tone.border}));
        if (p >= 18) svg.appendChild(svgEl("text", {x: x+p*.46, y: y+p*.6,
            "text-anchor":"middle", fill: v >= 2 ? tone.fill : tone.fg, "font-size": p*.42}, v === 1 ? 1 : 0));
    }));
}


function trace({grid}) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a.every(row => Array.isArray(row) && row.length === a[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a rectangular binary matrix.");
    const show = playback(), queue = [], cells = structuredClone(a);
    let best = 0, area = 0, head = 0;
    const build = () => ({cells, rows: [
        ["Queue", queue.slice(head, head + 6).map(p => p.join(",")), [], 68],
        ["Area", [area, "Best " + best], ["teal","emerald"], 94]
    ]});
    show("SCAN", "Gold marks queued land. Teal marks visited cells.", build);
    function push(x, y) {
        a[x][y] = 0;
        cells[x][y] = 2;
        queue.push([x,y]);
    }
    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < a[i].length; j++) {
            if (!a[i][j]) continue;
            push(i,j);
            area = 0;
            show("SEED", "Start an island at (" + i + ", " + j + ").", build);
            while (head < queue.length) {
                const [x,y] = queue[head++];
                cells[x][y] = 3;
                area++;
                for (const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])
                    if (a[u]?.[v] === 1) push(u,v);
                show("FLOOD", "Visit (" + x + ", " + y + ") and queue adjacent land.", build);
            }
            best = Math.max(best, area);
            show("COMPARE", "Island finished · area " + area, build);
        }
    }
    return show("COMPLETE", "Largest area · " + best, build, best);
}

export default {
    id: 695,
    title,
    subtitle: "Mark land as water when queued. Count each cell once when it leaves the queue.",
    stageOnly: true,
    fields: [
        {"key":"grid","type":"text","label":"Binary grid (JSON)","placeholder":"[[0,0,1],[1,1,0]]"}
    ],
    presets: [
        {"name":"Two islands","input":{"grid":"[[0,0,1],[1,1,0]]"}},
        {"name":"Winding coast","input":{"grid":"[[1,1,0,1,1],[1,0,0,0,1],[1,1,1,0,1],[0,0,1,0,0]]"}},
        {"name":"Diagonal","input":{"grid":"[[1,0],[0,1]]"}},
        {"name":"Water","input":{"grid":"[[0]]"}}
    ],
    randomInput() {
        return {grid: JSON.stringify(Array.from({length: 5}, () => Array.from({length: 7}, () => roll(2))))};
    },
    code: `class Solution {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int r = 0;
        int dx[] = {1, -1, 0, 0};
        int dy[] = {0, 0, 1, -1};
        queue<pair<int, int>> que;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j] == 0)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                que.push({i, j});
                grid[i][j] = 0;
                int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                while (que.size())
                {
                    int x = que.front().first;
                    int y = que.front().second;
                    que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    ++ c;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    for (int d = 0; d < 4; ++d)
                    {
                        int xx = x + dx[d];
                        int yy = y + dy[d];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (0 <= xx && xx < m && 0 <= yy && yy < n && grid[xx][yy] == 1)
                        {
                            grid[xx][yy] = 0;
                            que.push({xx, yy});
                        }
                    }
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                r = max(r, c);
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return r;
    }
};`.split("\n"),
    trace
};
