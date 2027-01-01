import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "766. Toeplitz Matrix";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ matrix }) {
    const a = typeof matrix === "string" ? JSON.parse(matrix) : matrix;
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length &&
        row.length === a[0].length && row.every(Number.isInteger))) throw Error("Use a rectangular integer matrix.");
    const show = playback();
    let checks = 0;
    const build = (i = 0, j = 0) => {
        const top = Math.max(0, Math.min(i - 3, a.length - 7));
        const start = Math.max(0, Math.min(j - 3, a[0].length - 7));
        const rows = a.slice(top, top + 7).map((row, r) => {
            const cells = row.slice(start, start + 7);
            return ["Row " + (top + r), cells, cells.map((v, c) => {
                const dr = top + r - i, dc = start + c - j;
                if (!i) return checks ? "emerald" : "neutral";
                if (dr !== dc) return "neutral";
                if (dr === -1) return "brass";
                if (!dr) return v === a[i - 1][j - 1] ? "emerald" : "crimson";
                return "indigo";
            }), 54];
        });
        return [...rows, ["Checks", [checks], ["teal"]]];
    };
    show("START", "Skip the first row and column.", build);
    for (let i = 1; i < a.length; i++) {
        for (let j = 1; j < a[i].length; j++) {
            checks++;
            const x = a[i - 1][j - 1], y = a[i][j];
            const at = " at (" + i + ", " + j + ")";
            if (x !== y) return show("MISMATCH", x + " ≠ " + y + at + " · false", () => build(i, j), false);
            show("MATCH", x + " = " + y + at, () => build(i, j));
        }
    }
    return show("COMPLETE", "All diagonals are constant · true", build, true);
}

export default {
    id: 766, title, stageOnly: true,
    subtitle: "Compare each interior cell with its upper-left neighbor. Stop at the first mismatch.",
    fields: [
        {"key":"matrix","type":"text","label":"Matrix (JSON)","placeholder":"[[1,2,3,4],[5,1,2,3],[9,5,1,2]]"}
    ],
    presets: [
        {"name":"Matching diagonals","input":{"matrix":"[[1,2,3,4],[5,1,2,3],[9,5,1,2]]"}},
        {"name":"Early mismatch","input":{"matrix":"[[1,2],[2,2]]"}},
        {"name":"Last cell","input":{"matrix":"[[1,0,3],[4,1,0],[8,4,2]]"}}
    ],
    randomInput() {
        const m = 2 + roll(4), n = 2 + roll(4);
        const values = Array.from({ length: m + n - 1 }, () => roll(10));
        const matrix = Array.from({ length: m }, (_, i) => values.slice(m - 1 - i, m - 1 - i + n));
        if (roll(2)) matrix[1 + roll(m - 1)][1 + roll(n - 1)] += 1;
        return { matrix: JSON.stringify(matrix) };
    },
    code: `class Solution {
public:
    bool isToeplitzMatrix(vector<vector<int>>& matrix) {
        for (int i = 1; i < matrix.size(); ++i)
            for (int j = 1; j < matrix[i].size(); ++j)
                if (matrix[i - 1][j - 1] != matrix[i][j])
                    return false;

        return true;
    }
};`.split("\n"),
    trace
};
