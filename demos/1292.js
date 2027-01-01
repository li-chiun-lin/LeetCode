import { createAtelierCanvas, drawAtelierHeader, drawCard, svgEl, fitFontSize, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1292. Maximum Side Length of a Square with Sum Less than or Equal to Threshold";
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

export function trace({ mat, threshold }) {
    const a = matrix(mat), m = a.length, n = a[0].length;
    if (a.some(row => row.some(v => v < 0)) || !Number.isInteger(threshold) || threshold < 0)
        throw Error("Use nonnegative integers.");
    const show = playback(), acc = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i < m; i++) {
        let sum = 0;
        for (let j = 0; j < n; j++) {
            sum += a[i][j];
            acc[i + 1][j + 1] = sum + acc[i][j + 1];
        }
        show("PREFIX SUMS", "Add each row total so far to the prefix above.", () => ({
            cells: board(acc, i + 1, 0, (v, x, y) => [x > i + 1 && y ? "·" : v, x === i + 1 ? "teal" : "neutral"]),
            rows: [["Row " + i, ["Sum " + sum]]]
        }));
    }
    let l = 0, r = Math.min(m, n), best;
    function state(i, j, len, sum, done = false) {
        const color = sum <= threshold ? "emerald" : "crimson";
        return {
            cells: board(a, i, j, (v, x, y) => [v, x >= i && x < i + len && y >= j && y < j + len ? color : "neutral"]),
            rows: [
                ["Side", done ? [len] : ["L " + l, len, "R " + r], done ? ["emerald"] : ["neutral", "brass"]],
                ["Sum", [sum + (sum <= threshold ? " ≤ " : " > ") + threshold], [color]]
            ]
        };
    }
    function check(len) {
        for (let i = 0; i + len <= m; i++) {
            for (let j = 0; j + len <= n; j++) {
                const sum = acc[i + len][j + len] - acc[i][j + len] - acc[i + len][j] + acc[i][j];
                const fits = sum <= threshold;
                show(fits ? "FITS" : "OVER LIMIT", fits ? "Square fits. Search larger sizes." :
                    "Test four prefix corners at (" + i + ", " + j + ").", () => state(i, j, len, sum));
                if (fits) {
                    best = [i, j, len, sum];
                    return true;
                }
            }
        }
        return false;
    }
    while (l <= r) {
        const mid = l + Math.floor((r - l) / 2);
        if (check(mid)) l = mid + 1;
        else r = mid - 1;
    }
    return show("COMPLETE", "Largest side · " + r, () => state(...best, true), r);
}

export default {
    id: 1292, title, stageOnly: true,
    subtitle: "Build row-wise prefix sums, then binary search the largest feasible square.",
    fields: [
        {"key":"mat","type":"text","label":"Nonnegative matrix (JSON)","placeholder":"[[1,1,3],[1,1,2],[3,2,4]]"},
        {"key":"threshold","type":"number","label":"Threshold","placeholder":"4"}
    ],
    presets: [
        {"name":"Two by two","input":{"mat":"[[1,1,3],[1,1,2],[3,2,4]]","threshold":4}},
        {"name":"No fit","input":{"mat":"[[5,6],[8,7]]","threshold":3}},
        {"name":"Offset square","input":{"mat":"[[9,9,9],[8,1,1],[7,0,2]]","threshold":4}}
    ],
    randomInput() {
        return { mat: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => roll(6)))),
            threshold: roll(30) };
    },
    code: `class Solution {
    bool check(vector<vector<int>>& acc, int len, int target)
    {
        int mm = acc.size();
        int nn = acc[0].size();

        for (int i = 0; i + len < mm; ++i)
            for (int j = 0; j + len < nn; ++j)
                if (acc[i + len][j + len]
                    - acc[i][j + len]
                    - acc[i + len][j]
                    + acc[i][j] <= target)
                    return true;

        return false;
    }
public:
    int maxSideLength(vector<vector<int>>& mat, int threshold) {
        int m = mat.size();
        int n = mat[0].size();
        vector<vector<int>> acc(m + 1, vector<int>(n + 1));

        for (int i = 0; i < m; ++i)
        {
            int sum = 0;
            for (int j = 0; j < n; ++j)
                acc[i + 1][j + 1] = (sum += mat[i][j]) + acc[i][j + 1];
        }

        int l = 0;
        int r = min(m, n);
        int mid = 0;

        while (l <= r)
        {
            mid = l + (r - l) / 2;

            if (check(acc, mid, threshold))
                l = mid + 1;
            else
                r = mid - 1;
        }

        return r;
    }
};`.split("\n"),
    trace
};
