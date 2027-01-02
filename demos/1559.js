import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1559. Detect Cycles in 2D Grid";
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

function readGrid(raw, valid) {
    const grid = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
    if (!Array.isArray(grid) || !grid[0]?.length || !grid.every(row =>
        Array.isArray(row) && row.length === grid[0].length && row.every(valid)))
        throw Error("Enter a rectangular JSON grid with the indicated cell values.");
    return grid;
}

const directions = [[1, 0], [0, -1], [-1, 0], [0, 1]];

function trace({ grid: raw }, clear) {
    const grid = readGrid(raw, x => typeof x === "string" && /^[a-z]$/.test(x));
    const show = playback(clear ? "Clear on pop" : "Skip parent");
    const visited = grid.map(row => row.map(() => false));
    const queue = [];
    let x, y, px, py, hit;
    const build = () => [
        ...grid.map((row, i) => ["Row " + i, row, row.map((_, j) =>
            hit === i + "," + j ? "crimson" : x === i && y === j ? "brass" :
            queue.some(([a, b]) => a === i && b === j) ? "indigo" :
            (clear ? !grid[i][j] : visited[i][j]) ? "teal" : "neutral")]),
        ["Queue", queue.map(([a, b]) => a + "," + b), "indigo"],
        ["Current", x == null ? [] : [x + "," + y], "brass"],
        ...(clear ? [] : [["Parent", px != null && px >= 0 ? [px + "," + py] : []]])
    ];
    for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[i].length; j++) {
            if (clear ? !grid[i][j] : visited[i][j]) continue;
            const letter = grid[i][j];
            // The source compares the start flag to true without setting it.
            queue.push([i, j, -1, -1]);
            while (queue.length) {
                [x, y, px, py] = queue.shift();
                if (clear) {
                    if (!grid[x][y]) {
                        hit = x + "," + y;
                        return show("CYCLE", "This cell was already cleared.", build, true);
                    }
                    grid[x][y] = 0;
                }
                for (const [dx, dy] of directions) {
                    const a = x + dx, b = y + dy;
                    if (!clear && a === px && b === py) continue;
                    if (grid[a]?.[b] !== letter) continue;
                    if (!clear) {
                        if (visited[a][b]) {
                            hit = a + "," + b;
                            return show("CYCLE", "Visited neighbor " + hit + " is not the parent.", build, true);
                        }
                        visited[a][b] = true;
                    }
                    queue.push([a, b, x, y]);
                }
                show(clear ? "CLEAR" : "EXPAND", "Queue adjacent " + letter + " cells from " + x + "," + y + ".", build);
            }
        }
    }
    x = y = px = py = null;
    return show("COMPLETE", "No cycle found.", build, false);
}

export default {
    id: 1559, title, stageOnly: true,
    subtitle: "Follow equal letters. Detect a visited neighbor other than the parent, or dequeue a cleared cell twice.",
    fields: [
        {"key":"grid","type":"text","label":"Lowercase letters (JSON grid)","placeholder":"[[\"a\",\"a\",\"a\"],[\"a\",\"b\",\"a\"],[\"a\",\"a\",\"a\"]]"}
    ],
    presets: [
        {"name":"Ring","input":{"grid":"[[\"a\",\"a\",\"a\"],[\"a\",\"b\",\"a\"],[\"a\",\"a\",\"a\"]]"}},
        {"name":"Open path","input":{"grid":"[[\"a\",\"a\"],[\"b\",\"a\"]]"}},
        {"name":"Square","input":{"grid":"[[\"a\",\"a\"],[\"a\",\"a\"]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 4 }, () => "ab"[roll(2)]))) };
    },
    approaches: [
        { name: "BFS with parent tracking", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    bool containsCycle(vector<vector<char>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int d[] = {1, 0, -1, 0, 1};
        // The standard Queue + BFS
        vector<vector<bool>> visited(m, vector<bool>(n));
        queue<vector<int>> que;
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                if (visited[i][j])
                    continue;
                que.push({-1, -1, i, j});
                visited[i][j] == true;
                while (que.size())
                {
                    // come from (pi, pj)
                    int pi = que.front()[0];
                    int pj = que.front()[1];
                    int ii = que.front()[2];
                    int jj = que.front()[3];
                    que.pop();
                    // the next step in 4 directions.
                    for (int k = 0; k < 4; ++k)
                    {
                        int iii = ii + d[k];
                        int jjj = jj + d[k + 1];
                        // avoid going back to where it came from.
                        if (iii == pi && jjj == pj)
                            continue;
                        // out of the grid, skip
                        if (iii < 0 || m <= iii || jjj < 0 || n <= jjj)
                            continue;
                        // with the same character,
                        if (grid[iii][jjj] == grid[i][j])
                        {
                            // loop found.
                            if (visited[iii][jjj])
                                return true;
                            // keep working
                            visited[iii][jjj] = true;
                            que.push({ii, jj, iii, jjj});
                        }
                    }
                }
            }
        return false;
    }
};`.split("\n") },
        { name: "BFS with grid clearing", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    bool containsCycle(vector<vector<char>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int d[] = {1, 0, -1, 0, 1};
        queue<vector<int>> que;
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j] == 0)
                    continue;
                que.push({i, j});
                // cache the character for that
                // the value grid[i][j] will be set to 0 to indicate 'visited'
                char val = grid[i][j];
                while (que.size())
                {
                    int ii = que.front()[0];
                    int jj = que.front()[1];
                    que.pop();
                    // if we get (ii, jj) from queue and
                    // (ii, jj) has already been visited, we found a loop.
                    if (grid[ii][jj] == 0)
                        return true;
                    // mark it as visited.
                    grid[ii][jj] = 0;
                    // the next step in 4 directions.
                    for (int k = 0; k < 4; ++k)
                    {
                        int iii = ii + d[k];
                        int jjj = jj + d[k + 1];
                        // out of the grid, skip
                        if (iii < 0 || m <= iii || jjj < 0 || n <= jjj)
                            continue;
                        // with the same character,
                        if (grid[iii][jjj] == val)
                        {
                            // keep working, but we don't mark it as visited here.
                            que.push({iii, jjj});
                        }
                    }
                }
            }
        return false;
    }
};`.split("\n") }
    ]
};
