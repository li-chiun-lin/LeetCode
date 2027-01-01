import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "892. Surface Area of 3D Shapes";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78 + 224;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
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

function plot(svg, width, { grid, active }) {
    const p = Math.min(64, 218 / grid.length);
    grid.forEach((row, i) => row.forEach((h, j) => {
        const x = width / 2 + (j - grid.length / 2) * p;
        const y = 188 + (i - grid.length / 2) * p;
        const tone = active.includes(i * grid.length + j) ? TONES.brass : h ? TONES.teal : TONES.neutral;
        drawCard(svg, x + 1, y + 1, p - 2, p - 2, tone.border, 1, tone.fill, p / 8);
        if (p >= 15) svg.appendChild(svgEl("text", { x: x + p / 2, y: y + p * .62,
            fill: tone.fg, "text-anchor": "middle", "font-size": p * .38 }, h));
    }));
}

function trace({ grid }) {
    const a = typeof grid === "string" ? JSON.parse(grid) : grid;
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length === a.length &&
        row.every(h => Number.isInteger(h) && h >= 0 && h <= 50))) throw Error("Use a square grid of heights from 0 to 50.");
    const n = a.length, show = playback();
    let area = 0;
    const build = (active = [], change = "—") => ({ grid: a, active, rows: [
        ["Change", [change], ["brass"]], ["Area", [area], ["teal"]]
    ] });
    show("HEIGHTS", "Count each tower before joining neighbors.", build);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            const h = a[i][j];
            if (!h) continue;
            area += 4 * h + 2;
            show("TOWER", "Include the top, bottom and four sides.", () => build([i*n+j], "4 × " + h + " + 2"));
        }
    }
    function join(i, j, r, c) {
        const overlap = Math.min(a[i][j], a[r][c]);
        area -= 2 * overlap;
        show(i === r ? "ACROSS" : "DOWN", "Remove both faces at each shared level.",
            () => build([i*n+j, r*n+c], "−2 × " + overlap));
    }
    for (let i = 0; i < n; i++)
        for (let j = 1; j < n; j++) join(i, j, i, j - 1);
    for (let j = 0; j < n; j++)
        for (let i = 1; i < n; i++) join(i, j, i - 1, j);
    return show("COMPLETE", area + " exposed unit faces", build, area);
}

export default {
    id: 892, title, stageOnly: true,
    subtitle: "Add isolated tower areas, then subtract shared faces in each direction.",
    fields: [
        { key: "grid", type: "text", label: "Tower heights (JSON)", placeholder: "[[1,2],[3,4]]" }
    ],
    presets: [
        { name: "Steps", input: {"grid":"[[1,2],[3,4]]"} },
        { name: "Hollow center", input: {"grid":"[[2,2,2],[2,0,2],[2,2,2]]"} },
        { name: "Single tower", input: {"grid":"[[3]]"} }
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => roll(6)))) };
    },
    code: `class Solution {
public:
    int surfaceArea(vector<vector<int>>& grid) {
        int n = grid.size();
        int s = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        // the overall suface if we do not consider the area that will be glued.
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j])
                    // 4 vertical sides plus top and botton area
                    s += grid[i][j] * 4 + 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        // cosider the north and south surface that must be glued
        for (int i = 0; i < n; ++i)
            for (int j = 1; j < n; ++j)
                // glue both sides
                s -= min(grid[i][j], grid[i][j - 1]) * 2;
\x20\x20\x20\x20\x20\x20\x20\x20
\x20\x20\x20\x20\x20\x20\x20\x20\x20
        // consider the east and west surface that must be glued
        for (int j = 0; j < n; ++j)
            for (int i = 1; i < n; ++i)
                // glue both sides
                s -= min(grid[i][j], grid[i - 1][j]) * 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
    trace
};
