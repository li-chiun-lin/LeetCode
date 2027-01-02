import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1605. Find Valid Matrix Given Row and Column Sums";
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
                const left = width === 420 ? 126 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ rowSum, colSum }) {
    const show = playback();
    const rows = rowSum.slice(), cols = colSum.slice();
    const sum = a => a.reduce((s, x) => s + x, 0);
    if (sum(rows) !== sum(cols) || [...rows, ...cols].some(x => x < 0))
        throw Error("Use nonnegative sums with equal totals.");
    const grid = rows.map(() => cols.map(() => 0));
    let r = -1, c = -1;
    const build = () => [
        ["Col left", cols, cols.map((x, j) => j === c ? "brass" : x === 0 ? "emerald" : "neutral")],
        ...grid.map((row, i) => ["Row " + i, row, row.map((x, j) =>
            i === r && j === c ? "brass" : x ? "teal" : "neutral")]),
        ["Row left", rows, rows.map((x, i) => i === r ? "brass" : x === 0 ? "emerald" : "neutral")]
    ];
    show("INITIALIZE", "Start with an empty matrix.", build);
    for (r = 0; r < rows.length; r++) {
        for (c = 0; c < cols.length && rows[r]; c++) {
            const value = Math.min(cols[c], rows[r]);
            const note = "min(" + cols[c] + ", " + rows[r] + ") = " + value;
            rows[r] -= value;
            cols[c] -= value;
            grid[r][c] += value;
            show("FILL", note, build);
        }
    }
    c = -1;
    return show("COMPLETE", "All remaining sums are zero.", build, grid);
}

export default {
    id: 1605, title, stageOnly: true,
    subtitle: "Fill each row from the left. Each cell takes the smaller of the two remaining sums.",
    fields: [
        {"key":"rowSum","type":"array","label":"Row sums","placeholder":"3,8"},
        {"key":"colSum","type":"array","label":"Column sums","placeholder":"4,7"}
    ],
    presets: [
        {"name":"Two rows","input":{"rowSum":[3,8],"colSum":[4,7]}},
        {"name":"Zero margins","input":{"rowSum":[0,5,2],"colSum":[3,0,4]}},
        {"name":"Rectangle","input":{"rowSum":[5,7],"colSum":[2,6,4]}}
    ],
    randomInput() {
        const grid = Array.from({ length: 3 }, () => [roll(5), roll(5), roll(5)]);
        return { rowSum: grid.map(row => row.reduce((a, b) => a + b)),
            colSum: grid[0].map((_, j) => grid.reduce((s, row) => s + row[j], 0)) };
    },
    code: `class Solution {
public:
    vector<vector<int>> restoreMatrix(vector<int>& rowSum, vector<int>& colSum) {
        int m = rowSum.size();
        int n = colSum.size();
        vector<vector<int>> ret(m, vector<int>(n, 0));

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n && rowSum[i]; ++j)
            {
                int d = min(colSum[j], rowSum[i]);
                rowSum[i] -= d;
                colSum[j] -= d;
                ret[i][j] += d;
            }

        return ret;
    }
};`.split("\n"),
    trace
};
