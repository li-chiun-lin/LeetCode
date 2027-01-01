import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1020. Number of Enclaves";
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
        const { cells, rows } = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 310;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                const pitch = Math.min(46, (width - 52) / cells[0].length, 220 / cells.length);
                cells.forEach((row, i) => row.forEach((v, j) => {
                    const tone = TONES[["neutral", "indigo", "brass", "teal", "crimson", "emerald"][v]];
                    svg.appendChild(svgEl("rect", {
                        x: width / 2 + (j - row.length / 2) * pitch, y: 188 + (i - cells.length / 2) * pitch,
                        width: pitch * 0.9, height: pitch * 0.9, rx: pitch * 0.15,
                        fill: v ? tone.border : tone.fill, stroke: tone.border
                    }));
                }));
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ grid }) {
    const a = typeof grid === "string" ? JSON.parse(grid) : structuredClone(grid);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length &&
        row.length === a[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a nonempty rectangular binary grid.");
    const show = playback(), m = a.length, n = a[0].length;
    const cells = structuredClone(a), queue = [];
    let total = 0, head = 0, enclosed = true, area = 0, x = 0, y = 0;
    function build() {
        const r = Math.max(0, Math.min(x - 5, m - 11)), c = Math.max(0, Math.min(y - 7, n - 15));
        return {
            cells: cells.slice(r, r + 11).map(row => row.slice(c, c + 15)),
            rows: [
                ...(m > 11 || n > 15 ? [["Top left", [r + "," + c]]] : []),
                ["Queue", queue.slice(head, head + 4).map(p => p.join(",")), Array(4).fill("brass")],
                ["Island", ["Area " + area, enclosed ? "No edge" : "Edge"], ["teal", enclosed ? "neutral" : "crimson"]],
                ["Count", [total], ["emerald"]]
            ]
        };
    }
    function push(i, j) {
        queue.push([i, j]);
        a[i][j] = 0;
        cells[i][j] = 2;
    }
    show("SCAN", "Blue marks land. Start inside the boundary.", build);
    for (let i = 1; i < m - 1; i++) {
        for (let j = 1; j < n - 1; j++) {
            if (!a[i][j]) continue;
            queue.length = head = area = 0;
            enclosed = true;
            x = i;
            y = j;
            push(i, j);
            show("SEED", "Gold marks land waiting in the queue.", build);
            while (head < queue.length) {
                [x, y] = queue[head++];
                cells[x][y] = 3;
                area++;
                for (const [u, v] of [[x, y + 1], [x, y - 1], [x + 1, y], [x - 1, y]]) {
                    if (a[u]?.[v] !== 1) continue;
                    push(u, v);
                    if (!u || !v || u === m - 1 || v === n - 1) enclosed = false;
                }
                show("VISIT", "Visit (" + x + ", " + y + "). " + (enclosed ? "Check all four neighbors." : "This island reaches an edge."), build);
            }
            if (enclosed) total += area;
            for (const [u, v] of queue) cells[u][v] = enclosed ? 5 : 4;
            show(enclosed ? "COUNT" : "EXCLUDE", enclosed ? "Add " + area + " enclosed cells." : "Exclude the entire red island.", build);
        }
    }
    return show("COMPLETE", "Green marks enclosed land · " + total + " cells.", build, total);
}

export default {
    id: 1020, title, stageOnly: true,
    subtitle: "Start BFS only on interior land. Count the whole component if it never reaches an edge.",
    fields: [
        {"key":"grid","type":"text","label":"Binary grid (JSON)","placeholder":"[[0,0,0,0],[1,0,1,0],[0,1,1,0],[0,0,0,0]]"}
    ],
    presets: [
        {"name":"Three enclosed","input":{"grid":"[[0,0,0,0],[1,0,1,0],[0,1,1,0],[0,0,0,0]]"}},
        {"name":"Open path","input":{"grid":"[[0,1,0],[0,1,1],[0,0,0]]"}},
        {"name":"Two islands","input":{"grid":"[[0,0,0,0,0],[0,1,0,1,0],[0,0,0,0,0]]"}},
        {"name":"Only edges","input":{"grid":"[[1,1],[1,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 5 }, () => Array.from({ length: 7 }, () => roll(2)))) };
    },
    code: `class Solution {
public:
    int numEnclaves(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int dx[] = {0, 0, 1, -1};
        int dy[] = {1, -1, 0, 0};
        queue<pair<int, int>> que;
        int c = 0;

        for (int i = 1; i < m - 1; ++i)
        {
            for (int j = 1; j < n - 1; ++j)
            {
                if (grid[i][j] == 0)
                    continue;

                que.push({i, j});
                grid[i][j] = 0;

                bool flag = true;
                int cc = 0;

                while (que.size())
                {
                    int ii = que.front().first;
                    int jj = que.front().second;
                    que.pop();

                    ++ cc;

                    for (int d = 0; d < 4; ++d)
                    {
                        int iii = ii + dx[d];
                        int jjj = jj + dy[d];

                        if (0 <= iii && iii < m && 0 <= jjj && jjj < n && grid[iii][jjj] == 1)
                        {
                            grid[iii][jjj] = 0;
                            que.push({iii, jjj});

                            if (iii == 0 || jjj == 0 || iii == m - 1 || jjj == n - 1)
                                flag = false;
                        }
                    }
                }

                c += flag * cc;
            }
        }

        return c;
    }
};`.split("\n"),
    trace
};
