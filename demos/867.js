import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "867. Transpose Matrix";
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
                const left = width === 420 ? 100 : 158;
                let y = 132 + Math.min(62 * Math.max(state.matrix.length, state.output.length), width / 2 - 40);
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                plot(svg, width, state);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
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

function plot(svg, width, { matrix, output, row, col }) {
    const pitch = Math.min(62, (width / 2 - 40) / Math.max(matrix.length, output.length));
    [matrix, output].forEach((grid, side) => {
        const mid = width * (side ? 0.75 : 0.25);
        drawPill(svg, mid, 94, 148, 30, (side ? "Output " : "Source ") + grid.length + " × " + grid[0].length, TONES.indigo);
        grid.forEach((line, i) => line.forEach((v, j) => {
            const x = mid + (j + 0.5 - line.length / 2) * pitch;
            const y = 122 + (i + 0.5) * pitch;
            const active = side ? i === col && j === row : i === row && j === col;
            const tone = active ? TONES.brass : side && v != null ? TONES.teal : TONES.neutral;
            drawCard(svg, x - pitch*.46, y - pitch*.46, pitch*.92, pitch*.92, tone.border, 1, tone.fill, pitch*.14);
            const label = String(v ?? "·");
            svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
                "text-anchor": "middle", "dominant-baseline": "central",
                "font-size": Math.min(20, pitch*.46, pitch*1.3/label.length) }, label));
        }));
    });
}

function trace({ matrix }) {
    matrix = typeof matrix === "string" ? JSON.parse(matrix) : matrix;
    if (!matrix.length || !matrix[0].length || !matrix.every(r => r.length === matrix[0].length && r.every(Number.isInteger)))
        throw Error("Enter a rectangular integer matrix.");
    const m = matrix.length, n = matrix[0].length, show = playback();
    const output = Array.from({ length: n }, () => Array(m).fill(null));
    let row = -1, col = -1;
    const build = () => ({ caption: "Row ↔ column", matrix, output, row, col, rows: [] });
    for (row = 0; row < m; row++) {
        for (col = 0; col < n; col++) {
            output[col][row] = matrix[row][col];
            show("COPY", "[" + row + "," + col + "] → [" + col + "," + row + "]  ·  " + matrix[row][col], build);
        }
    }
    return show("COMPLETE", "Transposed dimensions · " + n + " × " + m, build, output);
}

export default {
    id: 867, title, stageOnly: true,
    subtitle: "Read the source row by row. Write each value at the swapped coordinates.",
    fields: [
        { key: "matrix", type: "text", label: "Matrix (JSON)", placeholder: "[[1,2,3],[4,5,6]]" }
    ],
    presets: [
        { name: "Rectangle", input: { matrix: "[[1,2,3],[4,5,6]]" } },
        { name: "Square", input: { matrix: "[[1,2,3],[4,5,6],[7,8,9]]" } },
        { name: "Column", input: { matrix: "[[3],[-1],[8]]" } }
    ],
    randomInput() {
        const cols = 2 + roll(3);
        return { matrix: JSON.stringify(Array.from({ length: 2 + roll(3) },
            () => Array.from({ length: cols }, () => roll(19) - 9))) };
    },
    code: `class Solution {
public:
    vector<vector<int>> transpose(vector<vector<int>>& matrix) {
        int m = matrix.size();
        int n = matrix[0].size();
        vector<vector<int>> ret(n, vector<int>(m));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                ret[j][i] = matrix[i][j];
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
