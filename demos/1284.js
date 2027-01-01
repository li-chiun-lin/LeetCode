import { createAtelierCanvas, drawAtelierHeader, drawCard, svgEl, fitFontSize, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1284. Minimum Number of Flips to Convert Binary Matrix to Zero Matrix";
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

export function trace({ mat }) {
    const a = matrix(mat), m = a.length, n = a[0].length;
    if (m > 3 || n > 3 || a.some(row => row.some(v => v !== 0 && v !== 1)))
        throw Error("Use a binary matrix up to 3 × 3.");
    const show = playback(), path = [], d = [0, 1, 0, -1, 0];
    function flip(i, j) {
        a[i][j] ^= 1;
        for (let k = 0; k < 4; k++) {
            const x = i + d[k], y = j + d[k + 1];
            if (a[x]?.[y] !== undefined) a[x][y] ^= 1;
        }
    }
    function state(i = -2, j = -2, costs = []) {
        return {
            cells: board(a, i, j, (v, x, y) => [v, x === i && y === j ? "brass" :
                Math.abs(x - i) + Math.abs(y - j) === 1 ? "teal" : v ? "indigo" : "neutral"]),
            rows: [["Flips", path.slice()], ...costs]
        };
    }
    function dfs(i, j) {
        if (j === n) {
            i++;
            j = 0;
        }
        if (i === m) {
            const zero = a.every(row => row.every(v => !v));
            show("LEAF", zero ? "All clear. Return 0." : "Ones remain. Return penalty 100.", () => state());
            return zero ? 0 : 100;
        }
        show("SKIP", "First leave the gold cell unchanged.", () => state(i, j));
        const skip = dfs(i, j + 1);
        flip(i, j);
        path.push(i + "," + j);
        show("FLIP", "Toggle the gold cell and its teal neighbors.", () => state(i, j));
        const take = dfs(i, j + 1) + 1;
        flip(i, j);
        path.pop();
        const best = Math.min(skip, take);
        show("RESTORE", "Undo the flip and keep the lower cost.", () =>
            state(i, j, [["Costs", ["Skip " + skip, "Flip " + take], [skip <= take ? "teal" : "neutral", take < skip ? "teal" : "neutral"]]]));
        return best;
    }
    const cost = dfs(0, 0), result = cost >= 100 ? -1 : cost;
    return show("COMPLETE", result < 0 ? "No sequence clears the board." : "Minimum flips · " + result,
        () => state(-2, -2, [["Return", [result], ["emerald"]]]), result);
}

export default {
    id: 1284, title, stageOnly: true,
    subtitle: "Try skipping each cell before flipping its cross. Undo the flip on return.",
    fields: [
        {"key":"mat","type":"text","label":"Binary matrix up to 3 × 3 (JSON)","placeholder":"[[0,0],[0,1]]"}
    ],
    presets: [
        {"name":"Corner","input":{"mat":"[[0,0],[0,1]]"}},
        {"name":"Impossible","input":{"mat":"[[1,0]]"}},
        {"name":"Already clear","input":{"mat":"[[0]]"}},
        {"name":"Cross","input":{"mat":"[[0,1,0],[1,1,1],[0,1,0]]"}}
    ],
    randomInput() {
        return { mat: JSON.stringify(Array.from({ length: 2 }, () => [roll(2), roll(2)])) };
    },
    code: `class Solution {
    int d[5] = {0, 1, 0, -1, 0};

    bool isZero(vector<vector<int>>& mat)
    {
        for (auto &r : mat)
            for (auto c : r)
                if (c)
                    return false;

        return true;
    }

    void flip(vector<vector<int>>& mat, int i, int j)
    {
        int m = mat.size();
        int n = mat[0].size();

        mat[i][j] ^= 1;

        for (int k = 0; k < 4; ++k)
        {
            int ii = i + d[k];
            int jj = j + d[k + 1];

            if (0 <= ii && ii < m && 0 <= jj && jj < n)
                mat[ii][jj] ^= 1;
        }
    }

    int dfs(vector<vector<int>>& mat, int i, int j)
    {
        int m = mat.size();
        int n = mat[0].size();

        if (j == n)
        {
            ++ i;
            j = 0;
        }

        if (i == m)
            return isZero(mat) ? 0 : 100;

        int r1 = dfs(mat, i, j + 1);
        flip(mat, i, j);
        int r2 = dfs(mat, i, j + 1) + 1;
        flip(mat, i, j);

        return min(r1, r2);
    }

public:
    int minFlips(vector<vector<int>>& mat) {
        int r = dfs(mat, 0, 0);

        if (r >= 100)
            return -1;

        return r;

    }
};`.split("\n"),
    trace
};
