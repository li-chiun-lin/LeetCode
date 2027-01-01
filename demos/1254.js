import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1254. Number of Closed Islands";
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
        const { rows, board } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + 260;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, board);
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

function plot(svg, width, board) {
    const cols = board[0].length;
    const pitch = Math.min(54, (width - 56) / cols, 240 / board.length);
    board.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j + 0.5 - cols / 2) * pitch;
        const y = 202 + (i + 0.5 - board.length / 2) * pitch;
        const tone = TONES[color];
        drawCard(svg, x - pitch * .46, y - pitch * .46, pitch * .92, pitch * .92,
            tone.border, Math.min(1.5, pitch / 10), tone.fill, pitch * .15);
        if (pitch >= 14) svg.appendChild(svgEl("text", {
            x, y, fill: tone.fg, "text-anchor": "middle", "dominant-baseline": "central",
            "font-family": FONT_MONO, "font-size": Math.min(20, pitch * .48, pitch * 1.25 / String(value).length)
        }, value));
    }));
}

function trace({ grid }) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row)
        && row.length === a[0].length && row.every(x => x === 0 || x === 1)))
        throw Error("Enter a rectangular binary matrix.");
    const m = a.length, n = a[0].length, show = playback();
    const board = a.map(row => row.map(x => [x, x ? "indigo" : "neutral"]));
    let count = 0;
    const build = (pending = 0) => ({ board, rows: [
        ["Queued", [pending], ["brass"]], ["Closed", [count], ["emerald"]]
    ] });
    show("SCAN", "Start only on interior land (0). Blue marks water.", build);
    for (let i = 1; i < m - 1; i++) {
        for (let j = 1; j < n - 1; j++) {
            if (a[i][j]) continue;
            const queue = [];
            let closed = true;
            function push(x, y) {
                a[x][y] = 1;
                board[x][y][1] = "brass";
                queue.push([x, y]);
            }
            push(i, j);
            show("SEED", "Queue land at (" + i + ", " + j + ").", () => build(1));
            for (let head = 0; head < queue.length; head++) {
                const [x, y] = queue[head];
                board[x][y][1] = "teal";
                for (const [u, v] of [[x, y+1], [x, y-1], [x+1, y], [x-1, y]]) {
                    if (a[u]?.[v] !== 0) continue;
                    push(u, v);
                    if (!u || !v || u === m - 1 || v === n - 1) closed = false;
                }
                show("FLOOD", closed ? "Queue neighbors in gold. Teal marks visits."
                    : "Boundary reached. Finish visiting this island.", () => build(queue.length - head - 1));
            }
            if (closed) count++;
            for (const [x, y] of queue) board[x][y][1] = closed ? "emerald" : "crimson";
            show("CLASSIFY", closed ? "Surrounded by water. Count this island." : "Exclude this boundary island.", () => build());
        }
    }
    return show("COMPLETE", "Closed islands in green · " + count, () => build(), count);
}

export default {
    id: 1254, title, stageOnly: true,
    subtitle: "Flood land from interior cells. A single visit to the boundary rules out the whole island.",
    fields: [
        {"key":"grid","type":"text","label":"Binary grid (JSON)","placeholder":"[[1,1,1,1,1],[1,0,1,0,1],[1,1,1,1,1]]"}
    ],
    presets: [
        {"name":"Two enclosed","input":{"grid":"[[1,1,1,1,1],[1,0,1,0,1],[1,1,1,1,1]]"}},
        {"name":"Boundary leak","input":{"grid":"[[1,1,0,1,1],[1,0,0,0,1],[1,1,1,1,1]]"}},
        {"name":"Diagonal gaps","input":{"grid":"[[0,1,1,1,0],[1,0,1,0,1],[1,1,0,1,1],[1,1,1,1,1]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 6 }, (_, i) =>
            Array.from({ length: 7 }, (_, j) => +(roll(i && i < 5 && j && j < 6 ? 2 : 6) > 0)))) };
    },
    code: `class Solution {
public:
    int closedIsland(vector<vector<int>>& grid) {
        int r = 0;
        int m = grid.size();
        int n = grid[0].size();
        queue<pair<int, int>> que;
        int dx[] = {0, 0, 1, -1};
        int dy[] = {1, -1, 0, 0};

        for (int i = 1; i < m - 1; ++i)
            for (int j = 1; j < n - 1; ++j)
            {
                if (grid[i][j] == 1)
                    continue;

                que.push({i, j});
                grid[i][j] = 1;

                bool flag = true;

                while (que.size())
                {
                    int x = que.front().first;
                    int y = que.front().second;
                    que.pop();

                    for (int d = 0; d < 4; ++d)
                    {
                        int xx = x + dx[d];
                        int yy = y + dy[d];

                        if (0 <= xx && xx < m && 0<= yy && yy < n && grid[xx][yy] == 0)
                        {
                            grid[xx][yy] = 1;
                            que.push({xx, yy});

                            if (xx == 0 || xx == m - 1 || yy == 0 || yy == n - 1)
                                flag = false;
                        }
                    }
                }

                r += flag;
            }

        return r;
    }
};`.split("\n"),
    trace
};
