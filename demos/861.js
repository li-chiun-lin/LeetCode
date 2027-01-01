import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "861. Score After Flipping Matrix";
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
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { cells, row, col, scores }, pill) {
    const m = cells.length, n = cells[0].length;
    const pitch = Math.min(44, (width - 130) / n, 208 / m);
    const left = (width - n * pitch - 80) / 2;
    cells.forEach((bits, i) => {
        const y = 180 + (i + 0.5 - m / 2) * pitch;
        bits.forEach((bit, j) => {
            const tone = i === row || j === col ? TONES.brass : bit ? TONES.teal : TONES.neutral;
            const x = left + (j + 0.5) * pitch;
            drawCard(svg, x - pitch * 0.45, y - pitch * 0.45, pitch * 0.9, pitch * 0.9,
                tone.border, 1, tone.fill, pitch * 0.12);
            svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-size": pitch * 0.58,
                "font-family": FONT_MONO, "text-anchor": "middle", "dominant-baseline": "central" }, bit));
        });
        if (i < scores.length) svg.appendChild(svgEl("text", {
            x: left + n * pitch + 78, y, "font-family": FONT_MONO, "font-size": Math.min(16, pitch * 0.8),
            "text-anchor": "end", "dominant-baseline": "central", fill: (i === row ? TONES.brass : TONES.emerald).fg
        }, scores[i]));
    });
}

function trace({ grid }) {
    const cells = typeof grid === "string" ? JSON.parse(grid) : structuredClone(grid);
    if (!Array.isArray(cells) || !cells[0]?.length || !cells.every(r => Array.isArray(r) &&
        r.length === cells[0].length && r.every(v => v === 0 || v === 1))) throw Error("Enter a rectangular binary matrix.");
    const m = cells.length, n = cells[0].length, scores = [], show = playback();
    let sum = 0;
    const frame = (row = -1, col = -1) => () => ({ cells, row, col, scores,
        metric: scores.length ? "Sum " + sum : col >= 0 ? "Column " + col : row >= 0 ? "Row " + row : m + " × " + n });
    show("START", "The leftmost bit outweighs all remaining bits.", frame());
    for (let i = 0; i < m; ++i) {
        const flip = !cells[i][0];
        if (flip) for (let j = 0; j < n; ++j) cells[i][j] = 1 - cells[i][j];
        show(flip ? "FLIP ROW" : "KEEP ROW", flip ? "Toggle the row to set its leading bit." : "The leading bit is already one.", frame(i));
    }
    for (let j = 0; j < n; ++j) {
        let count = 0;
        for (const bits of cells) count += bits[j];
        const flip = count * 2 < m;
        if (flip) for (const bits of cells) bits[j] = 1 - bits[j];
        show(flip ? "FLIP COLUMN" : "KEEP COLUMN", count + " of " + m + " ones before the decision.", frame(-1, j));
    }
    for (let i = 0; i < m; ++i) {
        let v = 0;
        for (const bit of cells[i]) v = (v << 1) + bit;
        scores.push(v);
        sum += v;
        show("ADD ROW", cells[i].join("") + " in binary = " + v, frame(i));
    }
    return show("COMPLETE", "Maximum score · " + sum, frame(), sum);
}

export default {
    id: 861, title, stageOnly: true,
    subtitle: "Set every leading bit, maximize the ones in each column, then sum the binary rows.",
    fields: [
        { key: "grid", type: "text", label: "Binary grid (JSON)" }
    ],
    presets: [
        { name: "Mixed flips", input: {"grid":"[[0,0,1,1],[1,0,1,0],[1,1,0,0]]"} },
        { name: "Column tie", input: {"grid":"[[1,0],[1,1]]"} },
        { name: "Single zero", input: {"grid":"[[0]]"} }
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 6 }, () => roll(2)))) };
    },
    code: `class Solution {
public:
    int matrixScore(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int r_mask = (1 << n) - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> vec(m);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
        {
            if (grid[i][0])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // toggling row to set leading bits in i-th row
            for (int j = 0; j < n; ++j)
                grid[i][j] = 1 - grid[i][j];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int j = 0; j < n; ++j)
        {
            int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < m; ++i)
                cnt += grid[i][j];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (cnt * 2 >= m)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // toggling col to make more 1's than 0's in j-th column
            for (int i = 0; i < m; ++i)
                grid[i][j] = 1 - grid[i][j];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // sum the values
        int sum = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
        {
            int v = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 0; j < n; ++j)
                v = (v << 1) + grid[i][j];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            sum += v;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return sum;
    }
};`.split("\n"),
    trace
};
