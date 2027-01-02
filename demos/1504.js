import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1504. Count Submatrices With All Ones";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ mat }) {
    const a = typeof mat === "string" ? JSON.parse(mat) : mat;
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length &&
        row.length === a[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Use a rectangular binary matrix.");
    const show = playback(), n = a[0].length;
    let total = 0;
    for (let l = 0; l < a.length; l++) {
        for (let r = 0; r < n; r++) {
            let count = 0, ub = n;
            const build = (i, j) => [
                ...a.map((row, y) => ["Row " + y, row, row.map((v, x) => {
                    if (y === i && x === j) return v ? "emerald" : "crimson";
                    if (y === l && x === r) return "brass";
                    return y >= l && y <= i && x >= r && x <= j && x < ub ? "teal" : "neutral";
                })]),
                ["Corner", [l + "," + r, "col < " + ub], ["brass", "indigo"]],
                ["Local", [count]], ["Total", [total], ["emerald"]]
            ];
            for (let i = l; i < a.length; i++) {
                for (let j = r; j < ub; j++) {
                    if (a[i][j]) {
                        ++count;
                        show("EXTEND", "Count rectangle ending at (" + i + "," + j + ").", () => build(i, j));
                    } else {
                        ub = j;
                        show("NARROW", "Exclude column " + j + " and all to its right.", () => build(i, j));
                    }
                }
            }
            total += count;
            show("ADD", "Add " + count + " from this corner.", () => build(-1, -1));
        }
    }
    return show("COMPLETE", "All corners counted.", () => [
        ...a.map((row, i) => ["Row " + i, row, row.map(v => v ? "teal" : "neutral")])
    ], total);
}

export default {
    id: 1504, title, stageOnly: true,
    subtitle: "Fix each top-left corner and tighten the right boundary whenever a row hits zero.",
    fields: [
        {"key":"mat","type":"text","label":"Binary matrix (JSON)","placeholder":"[[1,0,1],[1,1,0],[1,1,0]]"}
    ],
    presets: [
        {"name":"Narrowing rows","input":{"mat":"[[1,0,1],[1,1,0],[1,1,0]]"}},
        {"name":"Solid rectangle","input":{"mat":"[[1,1,1],[1,1,1]]"}},
        {"name":"No rectangles","input":{"mat":"[[0,0],[0,0]]"}}
    ],
    randomInput() {
        const mat = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => roll(2)));
        return { mat: JSON.stringify(mat) };
    },
    code: `class Solution {
public:
    int numSubmat(vector<vector<int>>& mat) {
        int m = size(mat);
        int n = size(mat[0]);
        int ans = 0;

        auto count = [&](int l, int r)
        {
            int c = 0;
            int ub = n;

            for (int i = l; i < m; ++i)
                for (int j = r; j < ub; ++j)
                {
                    if (mat[i][j])
                        ++ c;
                    else
                        ub = j;
                }

            return c;
        };

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                ans += count(i, j);

        return ans;
    }
};`.split("\n"),
    trace
};
