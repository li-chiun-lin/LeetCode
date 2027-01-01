import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1314. Matrix Block Sum";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = 54;
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(92, space / columns);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ mat, k }) {
    const a = JSON.parse(mat), show = playback();
    if (!a.length || !a[0].length || !a.every(row => row.length === a[0].length && row.every(Number.isInteger)) ||
        !Number.isInteger(k) || k < 0) throw Error("Enter a rectangular matrix and a nonnegative radius.");
    const m = a.length, n = a[0].length;
    const result = a.map(row => row.map(() => 0));
    function grid(matrix, r, c, label, corners = []) {
        const top = Math.max(0, Math.min(r - 2, m - 5));
        const left = Math.max(0, Math.min(c - 2, n - 5));
        return matrix.slice(top, top + 5).map((row, i) => {
            const values = row.slice(left, left + 5);
            const tones = values.map((_, j) => {
                const x = top + i, y = left + j;
                const p = corners.findIndex(([u, v]) => x === u && y === v);
                if (p >= 0) return p === 0 || p === 3 ? "teal" : "crimson";
                return x === r && y === c ? "brass" : "neutral";
            });
            return [label + (top + i), values, tones];
        });
    }
    for (let c = 1; c < n; c++) {
        a[0][c] += a[0][c - 1];
        show("FIRST ROW", "Add the prefix immediately to the left.", () => grid(a, 0, c, "P"));
    }
    for (let r = 1; r < m; r++) {
        let acc = 0;
        for (let c = 0; c < n; c++) {
            acc += a[r][c];
            a[r][c] = a[r - 1][c] + acc;
            show("PREFIX", "Above " + a[r - 1][c] + " + row sum " + acc + " = " + a[r][c], () => grid(a, r, c, "P"));
        }
    }
    for (let r = 0; r < m; r++) {
        for (let c = 0; c < n; c++) {
            const left = c - k - 1, right = Math.min(n - 1, c + k);
            const top = r - k - 1, bottom = Math.min(m - 1, r + k);
            const corners = [[bottom, right], [top, right], [bottom, left], [top, left]];
            const [p, q, s, t] = corners.map(([x, y]) => a[x]?.[y] ?? 0);
            result[r][c] = p - q - s + t;
            show("BLOCK", p + " − " + q + " − " + s + " + " + t + " = " + result[r][c], () => [
                ...grid(a, r, c, "P", corners),
                ["Block", ["(" + r + "," + c + ")", result[r][c]], ["brass", "emerald"]]
            ]);
        }
    }
    return show("COMPLETE", (m > 5 || n > 5 ? "Top-left preview of " : "") + m + " × " + n + " block sums.",
        () => grid(result, -1, -1, "Row "), result);
}

export default {
    id: 1314, title, stageOnly: true,
    subtitle: "Accumulate rows into a 2D prefix matrix. Use four corners to isolate each clipped block.",
    fields: [
        {"key":"mat","type":"text","label":"Matrix (JSON)","placeholder":"[[1,2,3],[4,5,6],[7,8,9]]"},
        {"key":"k","type":"number","label":"Radius","placeholder":"1"}
    ],
    presets: [
        {"name":"Clipped edges","input":{"mat":"[[1,2,3],[4,5,6],[7,8,9]]","k":1}},
        {"name":"Whole matrix","input":{"mat":"[[1,2],[3,4]]","k":2}},
        {"name":"Single row","input":{"mat":"[[2,4,1,5]]","k":1}}
    ],
    randomInput() {
        return { mat: JSON.stringify(Array.from({length: 3}, () => Array.from({length: 4}, () => 1 + roll(9)))), k: 1 + roll(2) };
    },
    code: `class Solution {
public:
    vector<vector<int>> matrixBlockSum(vector<vector<int>>& mat, int k) {
        int m = mat.size();
        int n = mat[0].size();
        vector<vector<int>> ret(m, vector<int>(n));

        // r == 0;
        for (int c = 1; c < n; ++c)
            mat[0][c] += mat[0][c - 1];

        for (int r = 1; r < m; ++r)
        {
            int acc = 0;
            for (int c = 0; c < n; ++c)
                mat[r][c] = mat[r - 1][c] + (acc += mat[r][c]);
        }

        for (int r = 0; r < m; ++r)
        {
            for (int c = 0; c < n; ++c)
            {
                int left   = c - k - 1;
                int right  = min(n - 1, c + k);
                int top    = r - k - 1;
                int bottom = min( m - 1, r + k);

                ret[r][c] = mat[bottom][right]
                - (top    >= 0 && right >= 0 ? mat[top]   [right] : 0)
                - (bottom >= 0 && left  >= 0 ? mat[bottom][left]  : 0)
                + (top    >= 0 && left  >= 0 ? mat[top]   [left]  : 0);
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
