import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1463. Cherry Pickup II";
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

function trace({ grid }) {
    if (typeof grid === "string") grid = JSON.parse(grid);
    const n = grid.length, m = grid[0]?.length;
    if (!Array.isArray(grid) || !m || grid.some(row => !Array.isArray(row) || row.length !== m ||
        row.some(x => !Number.isInteger(x) || x < 0))) throw Error("Use a rectangular grid of nonnegative integers.");
    const show = playback("Two-robot DP");
    const dp = Array.from({ length: n + 1 }, () => Array.from({ length: m + 2 }, () => Array(m + 2).fill(0)));
    function build(i, a, b, best, gain) {
        const rows = grid.slice(Math.max(0, i - 2), i + 3).map((line, index) => {
            const r = index + Math.max(0, i - 2);
            return ["Row " + r, line, line.map((_, j) => r !== i ? "neutral" :
                j === a && j === b ? "emerald" : j === a ? "brass" : j === b ? "teal" : "neutral")];
        });
        const moves = dp[i + 1].slice(a, a + 3).map(line => line.slice(b, b + 3));
        moves.forEach((line, d) => rows.push(["ΔA " + (d - 1), line, line.map(x => x === best ? "emerald" : "neutral")]));
        rows.push(["ΔB", ["−1", "0", "+1"], "indigo"],
            ["DP", [gain + " + " + best + " = " + dp[i][a + 1][b + 1]], "emerald"]);
        return rows;
    }
    for (let i = n - 1; i >= 0; i--) {
        for (let a = 0; a < m; a++) {
            for (let b = 0; b < m; b++) {
                let best = 0;
                for (let da = -1; da <= 1; da++)
                    for (let db = -1; db <= 1; db++)
                        best = Math.max(best, dp[i + 1][a + da + 1][b + db + 1]);
                const gain = grid[i][a] + (a === b ? 0 : grid[i][b]);
                dp[i][a + 1][b + 1] = gain + best;
                show(a === b ? "SHARED" : "PAIR", "A at " + a + ", B at " + b + " collect " + gain + " on row " + i,
                    () => build(i, a, b, best, gain));
            }
        }
    }
    const result = dp[0][1][m], gain = grid[0][0] + (m === 1 ? 0 : grid[0][m - 1]);
    return show("COMPLETE", "Starting corners yield " + result + " cherries.",
        () => build(0, 0, m - 1, result - gain, gain), result);
}

export default {
    id: 1463, title, stageOnly: true,
    subtitle: "Work upward through column pairs. Take the best of nine next moves and count shared cells once.",
    fields: [
        {"key":"grid","type":"text","label":"Cherry grid (JSON)","placeholder":"[[3,1,1],[2,5,1],[1,5,5],[2,1,1]]"}
    ],
    presets: [
        {"name":"Four rows","input":{"grid":"[[3,1,1],[2,5,1],[1,5,5],[2,1,1]]"}},
        {"name":"Shared cherry","input":{"grid":"[[1,0,1],[0,9,0]]"}},
        {"name":"Empty field","input":{"grid":"[[0,0],[0,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => roll(10)))) };
    },
    code: `class Solution {
public:
    int cherryPickup(vector<vector<int>>& grid) {
        int row = grid.size();
        int col = grid[0].size();

        vector<vector<vector<int>>> dp(row + 1, vector<vector<int>>(col + 2, vector<int>(col + 2)));

        for (int i = row - 1; i >= 0; --i)
        {
            for (int j1 = 0; j1 < col; ++j1)
            {
                for (int j2 = 0; j2 < col; ++j2)
                {
                    int m = 0;

                    for (int d1 = -1; d1 <= 1; ++d1)
                        for (int d2 = -1; d2 <= 1; ++d2)
                            m = max(m, dp[i + 1][j1 + d1 + 1][j2 + d2 + 1]);

                    dp[i][j1 + 1][j2 + 1] = m + grid[i][j1] + (j1 == j2 ? 0 : grid[i][j2]);
                }
            }
        }

        return dp[0][1][col];
    }
};`.split("\n"),
    trace
};
