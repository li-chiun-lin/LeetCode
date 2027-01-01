import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "840. Magic Squares In Grid";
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
                const height = 426 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 370 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function plot(svg, width, { grid, colors }) {
    const cols = grid[0].length;
    const p = Math.min(58, (width - 60) / cols, 238 / grid.length);
    grid.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - cols / 2) * p;
        const y = 202 + (i - grid.length / 2) * p;
        const tone = TONES[colors[i][j]];
        svg.appendChild(svgEl("rect", { x, y, width: p * .94, height: p * .94, rx: p * .14,
            fill: tone.glow, stroke: tone.border }));
        if (p >= 15) svg.appendChild(svgEl("text", { x: x + p * .47, y: y + p * .62,
            "text-anchor": "middle", fill: tone.fg, "font-size": p * .44, "font-family": FONT_MONO }, v));
    }));
}

function trace({ grid }) {
    if (typeof grid === "string") grid = JSON.parse(grid);
    if (!Array.isArray(grid) || !grid[0]?.length || !grid.every(row => Array.isArray(row) &&
        row.length === grid[0].length && row.every(v => Number.isInteger(v) && v >= 0 && v <= 15)))
        throw Error("Use a rectangular grid of integers from 0 to 15.");
    const show = playback(), full = (1 << 10) - 2;
    const hits = grid.map(row => row.map(() => false));
    let count = 0;
    const build = (i, j, label, values, ok) => () => ({
        grid, colors: grid.map((row, r) => row.map((_, c) =>
            r >= i && r < i + 3 && c >= j && c < j + 3 ? ok ? "brass" : "crimson" :
                hits[r][c] ? "emerald" : "neutral")),
        rows: [[label, values, values.map(() => ok ? "teal" : "crimson")], ["Magic", [count], ["emerald"]]]
    });
    for (let i = 0; i + 2 < grid.length; i++) {
        for (let j = 0; j + 2 < grid[0].length; j++) {
            let mask = 0;
            for (let r = 0; r < 3; r++)
                for (let c = 0; c < 3; c++) mask |= 1 << grid[i + r][j + c];
            show("DIGITS", "Window (" + i + ", " + j + ") · need bits 1 through 9",
                build(i, j, "Mask", [mask.toString(2).padStart(10, "0")], mask === full));
            if (mask !== full) continue;
            function check(label, sums) {
                const ok = sums.every(v => v === 15);
                show(label, ok ? "All sums equal 15." : "A sum differs from 15. Skip this window.",
                    build(i, j, "Sums", sums, ok));
                return ok;
            }
            const sum = fn => fn(0) + fn(1) + fn(2);
            if (!check("ROWS", [0, 1, 2].map(r => sum(c => grid[i + r][j + c])))) continue;
            if (!check("COLUMNS", [0, 1, 2].map(c => sum(r => grid[i + r][j + c])))) continue;
            if (!check("DIAGONAL", [sum(d => grid[i + d][j + d])])) continue;
            if (!check("ANTI-DIAGONAL", [sum(d => grid[i + 2 - d][j + d])])) continue;
            count++;
            for (let r = i; r < i + 3; r++) hits[r].fill(true, j, j + 3);
            show("MATCH", "Count this square.", build(i, j, "Corner", [i, j], true));
        }
    }
    return show("COMPLETE", "Magic squares · " + count, build(-3, -3, "Target", [15], true), count);
}

export default {
    id: 840, title, stageOnly: true,
    subtitle: "Check the digit mask, then require every row, column and diagonal to sum to 15.",
    fields: [
        { key: "grid", type: "string", label: "Grid (JSON)" }
    ],
    presets: [
        { name: "Two windows", input: {"grid":"[[4,3,8,4],[9,5,1,9],[2,7,6,2]]"} },
        { name: "Wrong diagonals", input: {"grid":"[[1,5,9],[6,7,2],[8,3,4]]"} },
        { name: "Repeated digit", input: {"grid":"[[5,5,5],[5,5,5],[5,5,5]]"} },
        { name: "Too small", input: {"grid":"[[8]]"} }
    ],
    randomInput() {
        const grid = [[4,3,8],[9,5,1],[2,7,6]];
        if (roll(2)) grid.reverse();
        const rollSide = roll(2) ? 0 : 3;
        for (const row of grid) row.splice(rollSide, 0, roll(16));
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
public:
    int numMagicSquaresInside(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int full = (1 << 10) - 2;
        int cnt = 0;

        for (int i = 0; i + 2 < m; ++i)
            for (int j = 0; j + 2 < n; ++j)
            {
                // check 1 ~ 9
                int mask = 0;
                for (int r = 0; r < 3; ++r)
                    for (int c = 0; c < 3; ++c)
                        mask |= 1 << grid[i + r][j + c];

                if (mask != full)
                    continue;


                bool valid = true;

                // check row
                for (int r = 0; r < 3; ++r)
                {
                    int sum = 0;
                    for (int c = 0; c < 3; ++c)
                        sum += grid[i + r][j + c];

                    if (sum != 15)
                        valid = false;
                }

                if (! valid)
                    continue;

                // check col
                for (int c = 0; c < 3; ++c)
                {
                    int sum = 0;
                    for (int r = 0; r < 3; ++r)
                        sum += grid[i + r][j + c];

                    if (sum != 15)
                        valid = false;
                }

                if (! valid)
                    continue;

                // chekc diagnal
                int sum = 0;
                for (int d = 0; d < 3; ++d)
                    sum += grid[i + d][j + d];

                if (sum != 15)
                    continue;

                // check anti-diagnal
                sum = 0;
                for (int d = 0; d < 3; ++d)
                    sum += grid[i + 2 - d][j + d];

                if (sum != 15)
                    continue;

                ++ cnt;
            }

        return cnt;
    }
};`.split("\n"),
    trace
};
