import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "883. Projection Area of 3D Shapes";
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
        const active = (r === i || r === -1) && (c === j || c === -1);
        const tone = active ? TONES.brass : v ? TONES.teal : TONES.neutral;
        drawCard(svg, x - p * .46, y - p * .46, p * .92, p * .92, tone.border, Math.min(2, p / 12), tone.fill, p * .15);
        if (p >= 17) svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
            "dominant-baseline": "central", "font-family": FONT_MONO, "font-size": p * .39 }, v || "·"));
    }));
}

function trace({ grid }) {
    const cells = JSON.parse(grid), n = cells.length, show = playback();
    if (!Array.isArray(cells) || !n || !cells.every(row => Array.isArray(row) && row.length === n &&
        row.every(v => Number.isInteger(v) && v >= 0))) throw Error("Enter a square grid of nonnegative heights.");
    const areas = [0, 0, 0];
    let total = 0;
    function build(r, c, phase) {
        return { scene: { cells, r, c }, rows: [
            ["Projection", ["Top", "Columns", "Rows"], areas.map((_, i) => i === phase ? "brass" : "neutral")],
            ["Area", areas, areas.map(() => "teal")], ["Total", [total], ["emerald"]]
        ] };
    }
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            const gain = Number(cells[i][j] > 0);
            areas[0] += gain;
            total += gain;
            show("TOP", gain ? "Occupied · add one square." : "Empty · skip this square.", () => build(i, j, 0));
        }
    }
    for (let j = 0; j < n; j++) {
        let m = 0;
        for (let i = 0; i < n; i++) m = Math.max(m, cells[i][j]);
        areas[1] += m;
        total += m;
        show("COLUMN", "Column " + j + " contributes " + m + " squares.", () => build(-1, j, 1));
    }
    for (let i = 0; i < n; i++) {
        let m = 0;
        for (let j = 0; j < n; j++) m = Math.max(m, cells[i][j]);
        areas[2] += m;
        total += m;
        show("ROW", "Row " + i + " contributes " + m + " squares.", () => build(i, -1, 2));
    }
    return show("COMPLETE", areas.join(" + ") + " = " + total, () => build(), total);
}

export default {
    id: 883, title, stageOnly: true,
    subtitle: "Count occupied cells, then add the tallest tower in each column and row.",
    fields: [
        { key: "grid", type: "text", label: "Tower heights (JSON)", placeholder: "[[1,2],[3,4]]" }
    ],
    presets: [
        { name: "Four towers", input: {"grid":"[[1,2],[3,4]]"} },
        { name: "Hollow center", input: {"grid":"[[2,2,2],[2,1,2],[2,2,2]]"} },
        { name: "Gaps", input: {"grid":"[[1,0,3],[0,0,0],[2,4,0]]"} }
    ],
    randomInput() {
        const n = 2 + roll(4);
        return { grid: JSON.stringify(Array.from({ length: n }, () => Array.from({ length: n }, () => roll(7)))) };
    },
    code: `class Solution {
public:
    int projectionArea(vector<vector<int>>& grid) {
        int n = grid.size();
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                ret += grid[i][j] > 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int j = 0; j < n; ++j)
        {
            int m = 0;
            for (int i = 0; i < n; ++i)
                m = max(m, grid[i][j]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret += m;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            int m = 0;
            for (int j = 0; j < n; ++j)
                m = max(m, grid[i][j]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret += m;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
