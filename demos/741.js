import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "741. Cherry Pickup";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                draw({ w: width, mid, pill }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ w, mid, pill }, { grid, dp, n, i, p, detail }) {
    const size = Math.min(5, grid.length);
    const pitch = Math.min(42, (w / 2 - 39) / size, 164 / size);
    const start = k => Math.max(0, Math.min(k - 2, grid.length - size));
    [grid, dp].forEach((matrix, side) => {
        const cx = mid + (side ? 1 : -1) * (w - 42) / 4;
        pill(cx, 101, 158, side ? "Row pairs · dp" : "Field · " + n, "indigo");
        const top = start(i), left = start(side ? p : n - i);
        matrix.slice(top, top + size).forEach((line, y) => line.slice(left, left + size).forEach((v, x) => {
            const r = top + y, c = left + x;
            const active = side ? r === i && c === p : r + c === n && (r === i || r === p);
            const tone = active ? "brass" : v < 0 ? "crimson" : !side && r + c === n ? "teal" : "neutral";
            const offset = (size - 1) / 2;
            pill(cx + (x - offset) * pitch, 210 + (y - offset) * pitch, pitch - 2,
                v < 0 ? "×" : v, tone, pitch - 2);
        }));
    });
    pill(mid, 320, 348, detail, "teal");
}

function trace({ grid }) {
    if (typeof grid === "string") grid = JSON.parse(grid);
    const N = grid.length;
    if (!N || !grid.every(r => r.length === N)) throw Error("Use a square grid.");
    const { show, finish } = playback();
    const dp = Array.from({ length: N }, () => Array(N).fill(0));
    dp[0][0] = grid[0][0];
    const frame = (n, i, p, detail) => () => ({ grid, dp: dp.map(r => r.slice()), n, i, p, detail });
    show("START", "Both walkers start together.", frame(0, 0, 0, "Start = " + dp[0][0]));
    for (let n = 1; n < 2 * N - 1; ++n) {
        for (let i = N - 1; i >= 0; --i) {
            for (let p = N - 1; p >= 0; --p) {
                const j = n - i, q = n - p;
                if (j < 0 || j >= N || q < 0 || q >= N || grid[i][j] === -1 || grid[p][q] === -1) {
                    dp[i][p] = -1;
                    continue;
                }
                let best = dp[i][p];
                if (i) best = Math.max(best, dp[i - 1][p]);
                if (p) best = Math.max(best, dp[i][p - 1]);
                if (i && p) best = Math.max(best, dp[i - 1][p - 1]);
                const gain = grid[i][j] + (i === p ? 0 : grid[p][q]);
                dp[i][p] = best === -1 ? -1 : best + gain;
                show("DIAGONAL " + n, i === p ? "Count the shared cell once." : "Visit two distinct cells.",
                    frame(n, i, p, best < 0 ? "Unreachable" : best + " + " + gain + " = " + dp[i][p]));
            }
        }
    }
    const result = Math.max(dp[N - 1][N - 1], 0);
    return finish(result, "Maximum cherries = " + result, frame(2 * N - 2, N - 1, N - 1, "Destination row pair"));
}

export default {
    id: 741, title, stageOnly: true,
    subtitle: "Move two walkers along the same diagonal and count shared cherries once.",
    fields: [
        {"key":"grid","type":"text","label":"Square grid (JSON)","placeholder":"[[0,1,-1],[1,0,-1],[1,1,1]]"}
    ],
    presets: [
        {"name":"Around thorns","input":{"grid":"[[0,1,-1],[1,0,-1],[1,1,1]]"}},
        {"name":"Blocked","input":{"grid":"[[1,-1,1],[-1,1,0],[1,0,1]]"}},
        {"name":"Open field","input":{"grid":"[[1,1,1],[1,1,1],[1,1,1]]"}}
    ],
    randomInput() {
        const n = 3 + roll(3);
        return { grid: JSON.stringify(Array.from({ length: n }, (_, i) =>
            Array.from({ length: n }, (_, j) => !i || j === n - 1 || roll(5) ? roll(2) : -1))) };
    },
    code: `class Solution {
public:
    int cherryPickup(vector<vector<int>>& grid) {
        int N = grid.size();
        int M = (N << 1) - 1;
        vector<vector<int>> dp(N, vector<int>(N));
        dp[0][0] = grid[0][0];

        for (int n = 1; n < M; ++n)
            for (int i = N - 1; i >= 0; --i)
                for (int p = N - 1; p >= 0; --p)
                {
                    int j = n - i;
                    int q = n - p;

                    if (0 <= j && j < N && 0 <= q && q < N && grid[i][j] != -1 && grid[p][q] != -1)
                    {
                        if (0 <= i - 1)
                            dp[i][p] = max(dp[i][p], dp[i - 1][p]);

                        if (0 <= p - 1)
                            dp[i][p] = max(dp[i][p], dp[i][p - 1]);

                        if (0 <= i - 1 && 0 <= p - 1)
                            dp[i][p] = max(dp[i][p], dp[i - 1][p - 1]);

                        if (dp[i][p] != -1)
                            dp[i][p] += grid[i][j] + (i == p ? 0 : grid[p][q]);
                    }
                    else
                        dp[i][p] = -1;
                }

        return max(dp[N - 1][N - 1], 0);
    }
};`.split("\n"),
    trace
};
