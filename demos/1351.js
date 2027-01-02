import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1351. Count Negative Numbers in a Sorted Matrix";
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
        const { rows } = state;
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 328;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, state);
                drawCard(svg, 16, 314, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { cells }) {
    const cols = cells[0].length;
    const pitch = Math.min(52, (width - 40) / cols, 242 / cells.length);
    cells.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j - cols / 2) * pitch;
        const y = 190 + (i - cells.length / 2) * pitch;
        const tone = TONES[color];
        svg.appendChild(svgEl("rect", { x, y, width: pitch * .92, height: pitch * .92,
            rx: pitch * .16, fill: tone.fill, stroke: tone.border }));
        if (pitch >= 16) svg.appendChild(svgEl("text", { x: x + pitch * .46, y: y + pitch * .59,
            "text-anchor": "middle", "font-family": FONT_MONO, "font-size": pitch * Math.min(.46, 1.28 / String(value).length),
            fill: tone.fg }, value));
    }));
}

function trace({ grid }) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a.length || !a[0]?.length || !a.every((row, i) =>
        Array.isArray(row) && row.length === a[0].length && row.every((v, j) =>
            Number.isInteger(v) && (!i || v <= a[i - 1][j]) && (!j || v <= row[j - 1]))))
        throw Error("Rows and columns must be non-increasing integer sequences.");
    const show = playback(), n = a[0].length;
    let last = n - 1, count = 0, row = -1, c = 0;
    function build() {
        const cells = a.map((line, i) => line.map((v, j) => [v,
            i === row && j === c ? "brass" : i <= row && v < 0 ? "teal" : "neutral"]));
        return { cells, rows: [
            ["Last", [last], ["indigo"]],
            ["Count", [count], ["teal"]]
        ] };
    }
    show("START", "Start at column 0 with the full row in bounds.", build);
    for (row = 0; row < a.length; row++) {
        c = 0;
        while (c <= last && a[row][c] >= 0) c++;
        if (c !== n) {
            count += n - c;
            last = c;
        }
        show("SUFFIX", "Row " + row + " · add " + n + " − " + c + " = " + (n - c), build);
    }
    return show("COMPLETE", "Negative entries · " + count, build, count);
}

export default {
    id: 1351, title, stageOnly: true,
    subtitle: "Scan up to the previous boundary. Count the negative suffix of each row at once.",
    fields: [
        {"key":"grid","type":"text","label":"Sorted matrix (JSON)","placeholder":"[[4,3,2,-1],[3,2,1,-1],[1,1,-1,-2],[-1,-1,-2,-3]]"}
    ],
    presets: [
        {"name":"Staircase","input":{"grid":"[[4,3,2,-1],[3,2,1,-1],[1,1,-1,-2],[-1,-1,-2,-3]]"}},
        {"name":"No negatives","input":{"grid":"[[3,2],[1,0]]"}},
        {"name":"All negative","input":{"grid":"[[-1,-2,-3]]"}}
    ],
    randomInput() {
        const cols = 3 + roll(4), start = 2 + roll(6);
        return { grid: JSON.stringify(Array.from({ length: 4 }, (_, i) =>
            Array.from({ length: cols }, (_, j) => start - i - j))) };
    },
    code: `class Solution {
public:
    int countNegatives(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int last = n - 1;
        int cnt = 0;

        for (int i = 0; i < m; ++i)
        {
            int c = 0;
            while (c <= last && grid[i][c] >= 0)
                ++ c;

            if (c != n)
            {
                cnt += n - c;
                last = c;
            }
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
