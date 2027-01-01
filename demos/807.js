import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "807. Max Increase to Keep City Skyline";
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

function trace({ grid }) {
    const a = JSON.parse(grid), n = a.length;
    if (!Array.isArray(a) || !n || !a.every(row => Array.isArray(row) && row.length === n &&
        row.every(v => Number.isInteger(v) && v >= 0))) throw Error("Use a square grid of nonnegative heights.");
    const show = playback(), rowMax = Array(n).fill(0), colMax = Array(n).fill(0);
    let total = 0, r = 0, c = 0, raising = false;
    function rows() {
        const top = Math.max(0, Math.min(r - 2, n - 5));
        const left = Math.max(0, Math.min(c - 2, n - 5));
        const cols = colMax.slice(left, left + 5);
        return [
            ["Col max", cols, cols.map((_, j) => j + left === c ? "brass" : "teal")],
            ...a.slice(top, top + 5).map((row, i) => {
                const x = top + i;
                return ["R" + x + " max " + rowMax[x], row.slice(left, left + 5), cols.map((_, j) =>
                    x === r && j + left === c ? "brass" : raising && x * n + j + left < r * n + c ? "teal" : "neutral")];
            }),
            ["Increase", [total], ["emerald"]]
        ];
    }
    for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++) {
            rowMax[r] = Math.max(rowMax[r], a[r][c]);
            colMax[c] = Math.max(colMax[c], a[r][c]);
            show("SKYLINE", "Update row " + r + " and column " + c + " maxima.", rows);
        }
    }
    raising = true;
    for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++) {
            const limit = Math.min(rowMax[r], colMax[c]), gain = limit - a[r][c];
            total += gain;
            a[r][c] = limit;
            show("RAISE", "min(" + rowMax[r] + ", " + colMax[c] + ") = " + limit + " · gain " + gain, rows);
        }
    }
    return show("COMPLETE", "Total height gained · " + total, rows, total);
}

export default {
    id: 807, title, stageOnly: true,
    subtitle: "Find both skyline limits, then raise each building to the lower of the two.",
    fields: [
        { key: "grid", type: "text", label: "Square height grid (JSON)", placeholder: "[[3,0,8,4],[2,4,5,7],[9,2,6,3],[0,3,1,0]]" }
    ],
    presets: [
        { name: "City blocks", input: {"grid":"[[3,0,8,4],[2,4,5,7],[9,2,6,3],[0,3,1,0]]"} },
        { name: "Flat", input: {"grid":"[[2,2],[2,2]]"} },
        { name: "Corners", input: {"grid":"[[8,0,0],[0,5,0],[0,0,7]]"} }
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => roll(10)))) };
    },
    code: `class Solution {
public:
    int maxIncreaseKeepingSkyline(vector<vector<int>>& grid) {
        int n = grid.size();
        vector<int> limit_r(n), limit_c(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
            {
                limit_r[i] = max(limit_r[i], grid[i][j]);
                limit_c[j] = max(limit_c[j], grid[i][j]);
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                ret += min(limit_r[i], limit_c[j]) - grid[i][j];
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
