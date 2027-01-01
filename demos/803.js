import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "803. Bricks Falling When Hit";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

function trace({ grid, hits }) {
    const g = JSON.parse(grid), moves = JSON.parse(hits);
    if (!Array.isArray(g) || !g[0]?.length || !g.every(row => Array.isArray(row) &&
        row.length === g[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a rectangular binary grid.");
    if (!Array.isArray(moves) || !moves.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger) && g[p[0]]?.[p[1]] !== undefined))
        throw Error("Use [row, column] hits inside the grid.");
    const show = playback(), result = Array(moves.length).fill(0);
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let index = -1;
    function rows() {
        const [r, c] = moves[index] ?? [-1, -1];
        const top = Math.max(0, Math.min(r - 2, g.length - 6));
        const left = Math.max(0, Math.min(c - 3, g[0].length - 7));
        const board = g.slice(top, top + 6).map((row, i) => {
            const cells = row.slice(left, left + 7);
            return ["Row " + (top + i), cells.map(v => v > 0 ? "■" : v < 0 ? "×" : "·"),
                cells.map((v, j) => top + i === r && left + j === c ? "brass" :
                    v === 2 ? "teal" : v === 1 ? "indigo" : "neutral")];
        });
        board.push(["Fallen", [result.join("  ") || "∅"], ["emerald"]]);
        return board;
    }
    function dfs(r, c) {
        const stack = [[r, c]];
        let count = 0;
        while (stack.length) {
            const [x, y] = stack.pop();
            if (g[x]?.[y] !== 1) continue;
            g[x][y] = 2;
            count++;
            for (let k = 3; k >= 0; k--) stack.push([x + dirs[k][0], y + dirs[k][1]]);
        }
        return count;
    }
    for (const [r, c] of moves) g[r][c]--;
    show("ERASE", "Apply all hits. × marks a hit on empty space.", rows);
    for (let j = 0; j < g[0].length; j++) dfs(0, j);
    show("ROOF", "Teal bricks connect to the roof.", rows);
    for (index = moves.length - 1; index >= 0; index--) {
        const [r, c] = moves[index];
        if (g[r][c] === -1) {
            show("SKIP", "No brick at (" + r + ", " + c + ").", rows);
            continue;
        }
        g[r][c] = 1;
        if (r === 0 || dirs.some(([dr, dc]) => g[r + dr]?.[c + dc] === 2))
            result[index] = dfs(r, c) - 1;
        show("UNDO " + index, "Restore (" + r + ", " + c + ") · other bricks secured " + result[index], rows);
    }
    return show("COMPLETE", "Read fallen counts in the original hit order.", rows, result);
}

export default {
    id: 803, title, stageOnly: true,
    subtitle: "Erase all hits, mark roof-connected bricks, then restore hits in reverse order.",
    fields: [
        { key: "grid", type: "text", label: "Brick grid (JSON)", placeholder: "[[1,0,0,0],[1,1,1,0]]" },
        { key: "hits", type: "text", label: "Hits (JSON)", placeholder: "[[1,0]]" }
    ],
    presets: [
        { name: "Broken support", input: {"grid":"[[1,0,0,0],[1,1,1,0]]","hits":"[[1,0]]"} },
        { name: "Two supports", input: {"grid":"[[1,0,1],[1,1,1],[0,1,0]]","hits":"[[0,0],[0,2]]"} },
        { name: "Empty hit", input: {"grid":"[[1,0],[1,1]]","hits":"[[0,1],[0,0]]"} }
    ],
    randomInput() {
        const grid = [[1, 1, 1, 1, 1]];
        for (let r = 1; r < 4; r++) grid.push(grid[r - 1].map(v => v && Number(roll(4) > 0)));
        return { grid: JSON.stringify(grid), hits: JSON.stringify([0, 1, 2].map(r => [r, roll(5)])) };
    },
    code: `class Solution {
    int d[5] = {0, 1, 0, -1, 0};

    int dfs(vector<vector<int>>& g, int r, int c)
    {
        int cnt = 0;

        if (0 <= r && r < g.size() && 0 <= c && c < g[r].size() && g[r][c] == 1)
        {
            g[r][c] = 2;
            cnt = 1;

            for (int k = 0; k < 4; ++k)
                cnt += dfs(g, r + d[k], c + d[k + 1]);
        }

        return cnt;
    }

public:
    vector<int> hitBricks(vector<vector<int>>& grid, vector<vector<int>>& hits) {
        int m = grid.size();
        int n = grid[0].size();

        // applying the erasures.
        for (auto& h : hits)
            -- grid[h[0]][h[1]];

        vector<int> ret(hits.size());

        for (int j = 0; j < n; ++j)
            dfs(grid, 0, j);

        // reverse order
        for (int i = hits.size() - 1; i >= 0; --i)
        {
            int r = hits[i][0];
            int c = hits[i][1];

            // it has already been empty.
            if (grid[r][c] == -1)
                continue;

            // put the brick back.
            grid[r][c] = 1;

            // if this is the top row,\x20
            bool flag = r == 0;

            // or if any of the 4 adjacent cells is connected to top,\x20
            for (int k = 0; k < 4 && flag == false; ++k)
            {
                int rr = r + d[k];
                int cc = c + d[k + 1];

                if (0 <= rr && rr < m && 0 <= cc && cc < n && grid[rr][cc] == 2)
                    flag = true;
            }

            if (flag)
                ret[i] = dfs(grid, r, c) - 1;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
