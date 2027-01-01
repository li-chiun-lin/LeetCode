import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "934. Shortest Bridge";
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
                const top = 322, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, { cells, colors }) {
    const n = cells.length, p = Math.min(64, 246 / n);
    cells.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - n / 2) * p, y = 188 + (i - n / 2) * p;
        const tone = TONES[colors[i][j]];
        drawCard(svg, x, y, p * .93, p * .93, tone.border, 1, p < 18 ? tone.border : tone.fill, p * .14);
        if (p > 8 * String(v).length + 6) svg.appendChild(svgEl("text", {
            x: x + p * .465, y: y + p * .47, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": Math.min(21, p * .44, p * 1.25 / String(v).length),
            "text-anchor": "middle", "dominant-baseline": "central"
        }, v));
    }));
}


function trace({ grid }) {
    const cells = JSON.parse(grid), n = cells.length;
    if (!Array.isArray(cells) || n < 2 || n > 100 || !cells.every(row =>
        Array.isArray(row) && row.length === n && row.every(x => x === 0 || x === 1)))
        throw Error("Enter a square binary grid with two islands.");
    const a = structuredClone(cells), show = playback();
    const neighbors = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    const first = a.findIndex(row => row.includes(1));
    if (first < 0) throw Error("Two islands required.");
    const queue = [[first, a[first].indexOf(1)]], island = [];
    a[first][queue[0][1]] = 10;
    let distance = 0;
    function build(front) {
        const colors = a.map((row, i) => row.map((v, j) =>
            v === 10 ? (cells[i][j] ? "teal" : "indigo") : v ? "emerald" : "neutral"));
        for (const [x, y] of front) colors[x][y] = "brass";
        return { cells, colors, rows: [
            ["Gold", [front.length + " active cells"], ["brass"]],
            ["Flips", [distance], ["teal"]]
        ] };
    }
    for (const [x, y] of queue) {
        island.push([x, y]);
        for (const [u, v] of neighbors(x, y)) {
            if (a[u]?.[v] !== 1) continue;
            a[u][v] = 10;
            queue.push([u, v]);
        }
        show("MARK LAND", "Collect connected land from (" + x + ", " + y + ").", () => build([[x, y]]));
    }
    let head = 0;
    while (head < island.length) {
        const end = island.length;
        show("EXPAND", "Test all four neighbors of each gold cell.", () => build(island.slice(head)));
        while (head < end) {
            const [x, y] = island[head++];
            for (const [u, v] of neighbors(x, y)) {
                if (a[u]?.[v] === 0) {
                    a[u][v] = 10;
                    island.push([u, v]);
                } else if (a[u]?.[v] === 1) {
                    return show("CONNECTED", "Touch the second island after " + distance + " flips.",
                        () => build([[x, y], [u, v]]), distance);
                }
            }
        }
        distance++;
    }
    distance = 0;
    return show("COMPLETE", "No second island found.", () => build([]), 0);
}

export default {
    id: 934, title, stageOnly: true,
    subtitle: "Mark the first island, then expand all its cells one water layer at a time.",
    fields: [
        {"key":"grid","type":"text","label":"Two islands (JSON)","placeholder":"[[0,1],[1,0]]"}
    ],
    presets: [
        {"name":"Diagonal","input":{"grid":"[[0,1],[1,0]]"}},
        {"name":"Far corners","input":{"grid":"[[1,0,0],[0,0,0],[0,0,1]]"}},
        {"name":"Lagoon","input":{"grid":"[[1,1,1,1,1],[1,0,0,0,1],[1,0,1,0,1],[1,0,0,0,1],[1,1,1,1,1]]"}}
    ],
    randomInput() {
        const grid = Array.from({ length: 5 }, () => Array(5).fill(0));
        for (const r of [0, 4]) grid[r].fill(1, roll(3), 3 + roll(3));
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
public:
    int dx[4] = {1, -1, 0, 0};
    int dy[4] = {0, 0, 1, -1};
\x20\x20\x20\x20
    queue<pair<int, int>> markFirstIsland(vector<vector<int>>& grid)
    {
        int n = grid.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        int mark = 10;
        queue<pair<int, int>> que, que2;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j] != 1)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                que.push({i, j});
                grid[i][j] = mark;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                while (que.size())
                {
                    int x = que.front().first;
                    int y = que.front().second;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    que2.push(que.front());
                    que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    for (int d = 0; d < 4; ++d)
                    {
                        int xx = x + dx[d];
                        int yy = y + dy[d];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (0 <= xx && xx < n && 0 <= yy && yy < n && grid[xx][yy] == 1)
                        {
                            grid[xx][yy] = mark;
                            que.push({xx, yy});
                        }
                    }
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                return que2;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return {};
    }
\x20\x20\x20\x20
    int shortestBridge(vector<vector<int>>& grid) {
        int mark = 10;
        int n = grid.size();
        int s = 0;
        int dst = 0;
        queue<pair<int, int>> island1 = markFirstIsland(grid);

        while (s = island1.size())
        {
            while (s --)
            {
                int x = island1.front().first;
                int y = island1.front().second;
                island1.pop();

                for (int d = 0; d < 4; ++d)
                {
                    int xx = x + dx[d];
                    int yy = y + dy[d];

                    if (0 <= xx && xx < n && 0 <= yy && yy < n)
                    {
                        if (grid[xx][yy] == 0)
                        {
                            grid[xx][yy] = mark;
                            island1.push({xx, yy});
                        }
                        else if (grid[xx][yy] == 1)
                        {
                            return dst;
                        }
                    }
                }
            }

            ++ dst;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return 0;
    }
};`.split("\n"),
    trace
};
