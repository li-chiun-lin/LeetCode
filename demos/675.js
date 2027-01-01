import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, PALETTE } from "../site/atelier_svg.js";

const title = "675. Cut Off Trees for Golf Event";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {grid, si, sj, ti, tj, layer, sum}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const size = Math.min(72, 224 / grid.length, (width - 48) / grid[0].length);
    const active = new Set(layer.map(([i,j]) => i * grid[0].length + j));
    grid.forEach((row, i) => row.forEach((v, j) => {
        const x = mid + (j - (row.length - 1) / 2) * size;
        const y = 186 + (i - (grid.length - 1) / 2) * size;
        const tone = i === ti && j === tj ? "brass" : i === si && j === sj ? "indigo" :
            active.has(i * row.length + j) ? "teal" : !v ? "crimson" : "neutral";
        const label = !v ? "×" : v === 1 ? "·" : String(v);
        if (size > 24 && label.length * 5.1 + 18 <= size)
            pill(x, y, size - 4, label, tone, size - 5);
        else drawCard(svg, x-size*.45, y-size*.45, size*.9, size*.9,
            TONES[tone].border, 1, tone === "neutral" && v > 1 ? PALETTE.textMuted : TONES[tone].fill, 2);
    }));
    pill(mid - 111, 325, 116, "Walk " + sum, "indigo");
    pill(mid, 325, 96, "Wave", "teal");
    pill(mid + 111, 325, 116, ti == null ? "Goal" : grid[ti][tj], "brass");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 675,
    title,
    subtitle: "Visit trees by increasing height. Expand a queue one distance layer at a time.",
    stageOnly: true,
    fields: [
        {"key":"forest","label":"Forest grid (JSON)","type":"text","placeholder":"[[1,2,3],[0,0,4],[7,6,5]]"}
    ],
    presets: [
        {"name":"Winding path","input":{"forest":"[[1,2,3],[0,0,4],[7,6,5]]"}},
        {"name":"Disconnected","input":{"forest":"[[1,2,3],[0,0,0],[7,6,5]]"}},
        {"name":"First cut at start","input":{"forest":"[[2,3],[1,4]]"}},
        {"name":"No trees","input":{"forest":"[[1]]"}}
    ],
    randomInput() {
        let height = 2;
        const grid = Array.from({length: 4}, () => Array.from({length: 4}, () =>
            roll(5) === 0 ? 0 : roll(2) ? height++ : 1));
        grid[0][0] = 1;
        return {forest: JSON.stringify(grid)};
    },
    code: `class Solution {
    int bfs(vector<vector<int>>& forest, int si, int sj, int ti, int tj)
    {
        int m = forest.size();
        int n = forest[0].size();
        vector<vector<bool>> visited(m, vector<bool>(n));
        int d[] = {0, 1, 0, -1, 0};
        queue<pair<int, int>> que;
        que.push({si, sj});
        int step = 0;

        while (int s = que.size())
        {
            ++ step;

            while (s --)
            {
                auto [i, j] = que.front();
                que.pop();

                for (int k = 0; k < 4; ++k)
                {
                    int ii = i + d[k];
                    int jj = j + d[k + 1];

                    if (ii == ti && jj == tj)
                        return step;

                    if (0 <= ii && ii < m && 0 <= jj && jj < n && forest[ii][jj] && ! visited[ii][jj])
                    {
                        visited[ii][jj] = true;
                        que.push({ii, jj});
                    }
                }
            }
        }

        return -1;
    }

public:
    int cutOffTree(vector<vector<int>>& forest) {
        int m = forest.size();
        int n = forest[0].size();
        vector<pair<int, int>> tree;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (forest[i][j] > 1)
                    tree.push_back({i, j});

        sort(begin(tree), end(tree),\x20
            [&](pair<int, int>& a, pair<int, int>& b)
            {
                return forest[a.first][a.second] < forest[b.first][b.second];
            });

        int si = 0;
        int sj = 0;
        int sum = 0;

        for (auto [ti, tj] : tree)
        {
            if (si == ti && sj == tj)
            {
                forest[ti][tj] = 1;
                continue;
            }

            int s = bfs(forest, si, sj, ti, tj);
            if (s == -1)
                return -1;

            forest[ti][tj] = 1;

            si = ti;
            sj = tj;
            sum += s;
        }

        return sum;
    }
};`.split("\n"),
    trace({forest}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        const grid = JSON.parse(forest);
        if (!Array.isArray(grid) || !grid[0]?.length || !grid.every(row => Array.isArray(row) &&
            row.length === grid[0].length && row.every(v => Number.isInteger(v) && v >= 0)))
            throw Error("Use a nonempty rectangular grid of nonnegative integers.");
        const trees = [];
        grid.forEach((row,i) => row.forEach((v,j) => {
            if (v > 1) trees.push([i,j]);
        }));
        trees.sort(([a,b],[c,d]) => grid[a][b] - grid[c][d]);
        let si = 0, sj = 0, sum = 0;
        function frame(phase, note, ti, tj, layer = []) {
            show(phase, note, {grid, si, sj, ti, tj, layer, sum});
        }
        function bfs(ti, tj) {
            const visited = grid.map(row => row.map(() => false));
            const d = [0,1,0,-1,0];
            const queue = [[si,sj]];
            let head = 0, step = 0;
            while (head < queue.length) {
                const end = queue.length;
                if (!truncated) frame("BFS", "Distance " + step + " from start", ti, tj, queue.slice(head));
                ++step;
                while (head < end) {
                    const [i,j] = queue[head++];
                    for (let k = 0; k < 4; ++k) {
                        const a = i + d[k], b = j + d[k+1];
                        if (a === ti && b === tj) return step;
                        if (grid[a]?.[b] && !visited[a][b]) {
                            visited[a][b] = true;
                            queue.push([a,b]);
                        }
                    }
                }
            }
            return -1;
        }
        frame("SORT", trees.length + " trees in height order");
        let result = 0;
        for (const [ti,tj] of trees) {
            const distance = si === ti && sj === tj ? 0 : bfs(ti,tj);
            if (distance === -1) {
                result = -1;
                frame("COMPLETE", "Unreachable tree · return -1", ti, tj);
                break;
            }
            const height = grid[ti][tj];
            grid[ti][tj] = 1;
            si = ti;
            sj = tj;
            sum += distance;
            frame("CUT", "Cut " + height + " after " + distance + " steps");
        }
        if (result !== -1) {
            result = sum;
            frame("COMPLETE", "Total distance = " + sum);
        }
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
