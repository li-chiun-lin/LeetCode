import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "885. Spiral Matrix III";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 306;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                plot(svg, width, scene);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function plot(svg, width, { cells, r, c }) {
    const p = Math.min(56, (width - 56) / cells[0].length, 220 / cells.length);
    cells.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j + 0.5 - row.length / 2) * p;
        const y = 185 + (i + 0.5 - cells.length / 2) * p;
        const active = r === i && c === j;
        const tone = active ? TONES.brass : v ? TONES.teal : TONES.neutral;
        drawCard(svg, x - p * .46, y - p * .46, p * .92, p * .92, tone.border, Math.min(2, p / 12), tone.fill, p * .15);
        if (p >= 17) svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
            "dominant-baseline": "central", "font-family": FONT_MONO, "font-size": p * .39 }, v || "·"));
    }));
}

function trace({ rows, cols, rStart, cStart }) {
    if (![rows, cols, rStart, cStart].every(Number.isInteger) || rows > 100 || cols > 100 ||
        rStart < 0 || rStart >= rows || cStart < 0 || cStart >= cols) throw Error("Choose a valid start in a grid up to 100 × 100.");
    const show = playback(), result = [];
    const cells = Array.from({ length: rows }, () => Array(cols).fill(0));
    const di = [0, 1, 0, -1], dj = [1, 0, -1, 0];
    let i = rStart, j = cStart, d = 0, side = 1, left = 1;
    function build() {
        return { scene: { cells, r: i, c: j }, rows: [
            ["Position", ["(" + i + ", " + j + ")"], ["brass"]],
            ["Walk", [["East", "South", "West", "North"][d], left + " of " + side + " left"], ["indigo"]],
            ["Recorded", [result.length + " / " + rows * cols], ["teal"]]
        ] };
    }
    while (result.length < rows * cols) {
        const inside = i >= 0 && i < rows && j >= 0 && j < cols;
        if (inside) {
            result.push([i, j]);
            cells[i][j] = result.length;
        }
        show(inside ? "VISIT" : "OUTSIDE", inside ? "Record this cell before moving." : "Keep walking outside the grid.", build);
        i += di[d];
        j += dj[d];
        if (--left === 0) {
            side += d % 2;
            d = (d + 1) % 4;
            left = side;
        }
    }
    return show("COMPLETE", "Recorded all " + result.length + " cells in spiral order.", () => ({
        scene: { cells }, rows: [["Last visits", result.slice(-4).map(pair => pair.join(","))]]
    }), result);
}

export default {
    id: 885, title, stageOnly: true,
    subtitle: "Walk east, south, west and north. Increase the side length after every second turn.",
    fields: [
        { key: "rows", type: "number", label: "Rows", placeholder: "3" },
        { key: "cols", type: "number", label: "Columns", placeholder: "5" },
        { key: "rStart", type: "number", label: "Start row", placeholder: "1" },
        { key: "cStart", type: "number", label: "Start column", placeholder: "2" }
    ],
    presets: [
        { name: "Centered", input: {"rows":3,"cols":5,"rStart":1,"cStart":2} },
        { name: "Corner", input: {"rows":4,"cols":4,"rStart":0,"cStart":0} },
        { name: "One row", input: {"rows":1,"cols":4,"rStart":0,"cStart":0} }
    ],
    randomInput() {
        const rows = 2 + roll(4), cols = 2 + roll(5);
        return { rows, cols, rStart: roll(rows), cStart: roll(cols) };
    },
    code: `class Solution {
public:
    vector<vector<int>> spiralMatrixIII(int rows, int cols, int rStart, int cStart) {
        int di[] = {0, 1, 0, -1};
        int dj[] = {1, 0, -1, 0};
        int d = 0;
        int side = 1;
        int l = 1;
        int i = rStart;
        int j = cStart;
        vector<vector<int>> ret;
        int end = rows * cols;
\x20\x20\x20\x20
        while (ret.size() < end)
        {
            if (0 <= i && i < rows && 0 <= j && j < cols)
                ret.push_back({i, j});
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            i += di[d];
            j += dj[d];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (-- l == 0)
            {
                side += d % 2;
                d = (d + 1) % 4;
                l = side;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
