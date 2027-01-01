import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "931. Minimum Falling Path Sum";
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
                const top = 322, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                plot(svg, width, state, pill);
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, { cells, colors }) {
    const n = cells.length, p = Math.min(64, 246 / n);
    cells.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - n / 2) * p, y = 188 + (i - n / 2) * p;
        const tone = TONES[colors[i][j]];
        drawCard(svg, x, y, p * .93, p * .93, tone.border, 1, p < 18 ? tone.border : tone.fill, p * .14);
        if (p > 8 * String(v).length + 6) svg.appendChild(svgEl("text", {
            x: x + p * .465, y: y + p * .47, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": Math.min(21, p * .44, p * 1.25 / String(v).length),
            "text-anchor": "middle", "dominant-baseline": "central"
        }, v));
    }));
}


function trace({ matrix }) {
    const cells = JSON.parse(matrix), n = cells.length;
    if (!Array.isArray(cells) || !n || n > 100 || !cells.every(row =>
        Array.isArray(row) && row.length === n && row.every(Number.isInteger)))
        throw Error("Enter a square matrix of integers.");
    const show = playback();
    let best = Infinity, col = 0;
    function build(r, c, parents, value) {
        const colors = cells.map((row, i) => row.map((_, j) => {
            if (i === r && j === c) return parents ? "brass" : "emerald";
            if (parents && i === r - 1 && Math.abs(j - c) <= 1) return "teal";
            return "neutral";
        }));
        const rows = parents ? [
            ["Above", parents, parents.map(() => "teal")],
            ["Update", [value + " + " + Math.min(...parents) + " = " + cells[r][c]], ["brass"]]
        ] : [["Best col", [col]], ["Minimum", [best], ["emerald"]]];
        return { cells, colors, rows };
    }
    for (let r = 1; r < n; r++) {
        for (let c = 0; c < n; c++) {
            const parents = cells[r - 1].slice(Math.max(0, c - 1), c + 2);
            const value = cells[r][c];
            cells[r][c] += Math.min(...parents);
            show("ACCUMULATE", "Row " + r + ", column " + c + " · add the smallest teal value.",
                () => build(r, c, parents, value));
        }
    }
    for (let c = 0; c < n; c++) {
        if (cells[n - 1][c] < best) {
            best = cells[n - 1][c];
            col = c;
        }
        show("SCAN", "Compare column " + c + " with the running minimum.", () => build(n - 1, col));
    }
    return show("COMPLETE", "Minimum falling sum = " + best, () => build(n - 1, col), best);
}

export default {
    id: 931, title, stageOnly: true,
    subtitle: "Add the cheapest reachable predecessor to each cell, then scan the last row.",
    fields: [
        {"key":"matrix","type":"text","label":"Square matrix (JSON)","placeholder":"[[2,1,3],[6,5,4],[7,8,9]]"}
    ],
    presets: [
        {"name":"Three paths","input":{"matrix":"[[2,1,3],[6,5,4],[7,8,9]]"}},
        {"name":"Negative costs","input":{"matrix":"[[-19,57],[-40,-5]]"}},
        {"name":"One cell","input":{"matrix":"[[-7]]"}}
    ],
    randomInput() {
        return { matrix: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => roll(20) - 8))) };
    },
    code: `class Solution {
public:
    int minFallingPathSum(vector<vector<int>>& matrix) {
        int n = matrix.size();
        int n1 = n - 1;
\x20\x20\x20\x20\x20
        for (int r = 0, r1 = 1; r < n1; ++r, ++r1)
        {
            matrix[r1][0] += min(matrix[r][0], matrix[r][1]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int c = 1; c < n1; ++c)
                matrix[r1][c] +=\x20
                    min(matrix[r][c], min(matrix[r][c - 1], matrix[r][c + 1]));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            matrix[r1][n1] +=\x20\x20
                min(matrix[r][n - 2], matrix[r][n1]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            ret = min(ret, matrix[n1][i]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
