import { createAtelierCanvas, drawAtelierHeader, drawCard, svgEl, fitFontSize, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1289. Minimum Falling Path Sum II";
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
        const { rows, cells } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                const pitch = Math.min(54, (width - 60) / cells[0].length, 260 / cells.length);
                let top = 88 + pitch * cells.length;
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
                cells.forEach((row, i) => row.forEach(([value, color], j) => {
                    const x = width / 2 + (j + 0.5 - row.length / 2) * pitch;
                    const y = 76 + (i + 0.5) * pitch;
                    const tone = TONES[color] ?? TONES.neutral;
                    const size = pitch - 4;
                    drawCard(svg, x - size / 2, y - size / 2, size, size, tone.border, 1.4, tone.fill, 6);
                    svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle",
                        "dominant-baseline": "central", "font-family": FONT_MONO,
                        "font-size": fitFontSize(value, size - 4, 18, 5) }, value));
                }));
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

function matrix(text) {
    const a = JSON.parse(text);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) &&
        row.length && row.length === a[0].length && row.every(Number.isInteger)))
        throw Error("Enter a rectangular matrix of integers.");
    return a;
}

// Keep the active cell visible on large boards.
function board(a, r, c, paint) {
    const top = Math.max(0, Math.min(r - 4, a.length - 8));
    const left = Math.max(0, Math.min(c - 5, a[0].length - 10));
    return a.slice(top, top + 8).map((row, i) =>
        row.slice(left, left + 10).map((v, j) => paint(v, top + i, left + j)));
}

export function trace({ grid }) {
    const a = matrix(grid), n = a.length, show = playback();
    if (a[0].length !== n) throw Error("Enter a square grid.");
    function state(r, source, target, note) {
        return {
            cells: board(a, r, source < 0 ? a[r].indexOf(Math.min(...a[r])) : source, (v, i, j) => [v, i === r - 1 && j === source ? "brass" :
                i === r && target(j) ? "emerald" : i < r ? "indigo" : "neutral"]),
            rows: [["Row " + r, [note], ["teal"]]]
        };
    }
    show("BASE", "The first row already holds path costs.", () => state(0, 0, () => true, "Starting costs"));
    for (let r = 1; r < n; r++) {
        const prev = a[r - 1];
        const first = prev.indexOf(Math.min(...prev));
        for (let c = 0; c < n; c++) {
            if (c !== first) a[r][c] += prev[first];
        }
        show("MINIMUM", "Add the gold minimum to the green cells.", () =>
            state(r, first, j => j !== first, "Skip column " + first));
        let second = -1;
        for (let c = 0; c < n; c++) {
            if (c !== first && (second === -1 || prev[second] > prev[c])) second = c;
        }
        const old = a[r][first];
        a[r][first] += prev[second];
        show("SECOND MINIMUM", "Use a different source column for the gap.", () =>
            state(r, second, j => j === first, old + " + (" + prev[second] + ") = " + a[r][first]));
    }
    const result = Math.min(...a[n - 1]), col = a[n - 1].indexOf(result);
    return show("COMPLETE", "Minimum falling path sum · " + result, () =>
        state(n - 1, -1, j => a[n - 1][j] === result, "Minimum at column " + col), result);
}

export default {
    id: 1289, title, stageOnly: true,
    subtitle: "Add the previous row minimum everywhere except its own column. Use the runner-up there.",
    fields: [
        {"key":"grid","type":"text","label":"Square grid (JSON)","placeholder":"[[1,2,3],[4,5,6],[7,8,9]]"}
    ],
    presets: [
        {"name":"Ascending","input":{"grid":"[[1,2,3],[4,5,6],[7,8,9]]"}},
        {"name":"Tied minima","input":{"grid":"[[-3,-3],[2,1]]"}},
        {"name":"Single row","input":{"grid":"[[7]]"}}
    ],
    randomInput() {
        const n = 2 + roll(4);
        return { grid: JSON.stringify(Array.from({ length: n }, () => Array.from({ length: n }, () => roll(21) - 10))) };
    },
    code: `class Solution {
public:
    int minFallingPathSum(vector<vector<int>>& grid) {
        int n = grid.size();

        for (int r = 1; r < n; ++r)
        {
            // find the index of the minimal element in the previous row
            int min_idx = min_element(begin(grid[r - 1]), end(grid[r - 1])) - begin(grid[r - 1]);

            // for every column in the current row, except the column correspondence with \`min_idx\`,
            // update it with the minimal element in the previous row.
            for (int c = 0; c < n; ++c)
            {
                if (c == min_idx)
                    continue;

                grid[r][c] += grid[r - 1][min_idx];
            }

            // find the second minimal element in the previous row
            int min_idx2 = -1;

            for (int c = 0; c < n; ++c)
            {
                if (c == min_idx)
                    continue;

                if (min_idx2 == -1 || grid[r - 1][min_idx2] > grid[r - 1][c])
                    min_idx2 = c;
            }

            // update the one column that correspondence with \`min_idx\`
            // with the second minimal element in the previous row
            grid[r][min_idx] += grid[r - 1][min_idx2];
        }

        return *min_element(begin(grid.back()), end(grid.back()));
    }
};`.split("\n"),
    trace
};
