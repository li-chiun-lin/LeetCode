import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "764. Largest Plus Sign";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ n, mines }) {
    const holes = typeof mines === "string" ? JSON.parse(mines) : mines;
    if (!Number.isInteger(n) || n < 1 || n > 500 || !Array.isArray(holes) ||
        !holes.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isInteger(v) && v >= 0 && v < n)))
        throw Error("Use a grid of size 1–500 and mine coordinates inside it.");
    const matrix = (v = 0) => Array.from({ length: n }, () => Array(n).fill(v));
    const grid = matrix(1), left = matrix(), right = matrix(), down = matrix(), up = matrix();
    const show = playback();
    let best = 0, br = 0, bc = 0;
    for (const [r, c] of holes) grid[r][c] = 0;
    const build = (r, c, scanning = false) => {
        const rows = [], top = Math.max(0, Math.min(n - 7, r - 3)), start = Math.max(0, Math.min(n - 7, c - 3));
        const runs = [left[r][c], right[r][c], down[r][c], up[r][c]];
        const order = Math.min(...runs);
        for (let i = top; i < Math.min(n, top + 7); i++) {
            const cells = grid[i].slice(start, start + 7);
            rows.push(["Row " + i, cells.map(v => v ? "1" : "×"), cells.map((v, k) => {
                const j = start + k;
                if (!v) return "crimson";
                if (scanning) return i === r || j === c ? "indigo" : "neutral";
                if (i === r && j === c) return "brass";
                return (i === r && Math.abs(j - c) < order) || (j === c && Math.abs(i - r) < order) ? "teal" : "neutral";
            }), 48]);
        }
        rows.push(["(" + r + "," + c + ")", runs.map((v, i) => "→←↓↑"[i] + v),
            runs.map(v => v === order ? "brass" : "indigo")]);
        if (!scanning) rows.push(["Order", [order, "Best " + best], ["teal", "emerald"]]);
        return rows;
    };
    for (let i = 0; i < n; i++) {
        left[i][0] = grid[i][0];
        right[i][n - 1] = grid[i][n - 1];
        down[0][i] = grid[0][i];
        up[n - 1][i] = grid[n - 1][i];
    }
    for (let i = 0; i < n; i++) {
        for (let j = 1; j < n; j++) {
            if (grid[i][j]) left[i][j] = left[i][j - 1] + 1;
            if (grid[j][i]) down[j][i] = down[j - 1][i] + 1;
        }
        for (let j = n - 2; j >= 0; j--) {
            if (grid[i][j]) right[i][j] = right[i][j + 1] + 1;
            if (grid[j][i]) up[j][i] = up[j + 1][i] + 1;
        }
        show("SWEEP", "Scan row and column " + i + " both ways. Mines reset runs.", () => build(i, i, true));
    }
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            const order = Math.min(up[i][j], down[i][j], left[i][j], right[i][j]);
            if (order > best) {
                best = order;
                br = i;
                bc = j;
            }
            show("CENTER", "Shortest run including the center · " + order, () => build(i, j));
        }
    }
    return show("COMPLETE", "Largest plus order · " + best, () => build(br, bc), best);
}

export default {
    id: 764, title, stageOnly: true,
    subtitle: "Count consecutive ones from all four directions. The shortest run at each center determines its order.",
    fields: [
        {"key":"n","type":"number","label":"Grid size","placeholder":"5"},
        {"key":"mines","type":"text","label":"Mines (JSON)","placeholder":"[[4,2]]"}
    ],
    presets: [
        {"name":"Broken arm","input":{"n":5,"mines":"[[4,2]]"}},
        {"name":"Clear grid","input":{"n":5,"mines":"[]"}},
        {"name":"Blocked center","input":{"n":3,"mines":"[[1,1]]"}}
    ],
    randomInput() {
        const n = 3 + roll(5), mines = [];
        for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++)
                if (!roll(5)) mines.push([i, j]);
        return { n, mines: JSON.stringify(mines) };
    },
    code: `class Solution {
public:
    int orderOfLargestPlusSign(int n, vector<vector<int>>& mines) {
        vector<vector<int>> grid(n, vector<int>(n, 1));
        vector<vector<int>> left(n, vector<int>(n));
        vector<vector<int>> right(n, vector<int>(n));
        vector<vector<int>> up(n, vector<int>(n));
        vector<vector<int>> down(n, vector<int>(n));

        for (auto& x : mines)
            grid[x[0]][x[1]] = 0;

        for (int i = 0; i < n; ++i)
        {
            left[i][0] = grid[i][0];
            right[i][n - 1] = grid[i][n - 1];

            down[0][i] = grid[0][i];
            up[n - 1][i] = grid[n - 1][i];
        }

        for (int i = 0; i < n; ++i)
        {
            for (int j = 1; j < n; ++j)
            {
                if (grid[i][j])
                    left[i][j] = left[i][j - 1] + 1;

                if (grid[j][i])
                    down[j][i] = down[j - 1][i] + 1;
            }

            for (int j = n - 2; j >= 0; --j)
            {
                if (grid[i][j])
                    right[i][j] = right[i][j + 1] + 1;

                if (grid[j][i])
                    up[j][i] = up[j + 1][i] + 1;
            }
        }

        int ret = 0;

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                ret = max(ret, min(min(up[i][j], down[i][j]), min(left[i][j], right[i][j])));

        return ret;
    }
};`.split("\n"),
    trace
};
