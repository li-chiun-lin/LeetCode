import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1074. Number of Submatrices That Sum to Target";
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
        const { rows, plot } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 318;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPlot(svg, width, plot);
                drawCard(svg, 16, 304, width - 32, top - 296);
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

function drawPlot(svg, width, { cells, k, l, r }) {
    const cols = cells[0].length;
    const dx = Math.min(86, (width - 36) / cols), dy = Math.min(56, 224 / cells.length);
    cells.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - (cols - 1) / 2) * dx, y = 183 + (i - (cells.length - 1) / 2) * dy;
        const tone = j < l || j > r ? TONES.neutral : i === k ? TONES.brass : TONES.teal;
        drawCard(svg, x - dx / 2 + 2, y - dy / 2 + 2, dx - 4, dy - 4, tone.border, 1.4, tone.fill, 8);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": Math.min(18, (dx - 8) / (0.62 * String(v).length)), "text-anchor": "middle", "dominant-baseline": "central" }, v));
    }));
}

export function trace({ matrix, target }) {
    const a = typeof matrix === "string" ? JSON.parse(matrix) : structuredClone(matrix);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length && row.length === a[0].length && row.every(Number.isInteger)))
        throw Error("Enter a rectangular integer matrix.");
    const show = playback(), n = a[0].length;
    let count = 0;
    function plot(k = -1, l = -1, r = -1) {
        const x = Math.max(0, r - 7), y = Math.max(0, k - 4);
        return { cells: a.slice(y, y + 5).map(row => row.slice(x, x + 8)), k: k - y, l: l - x, r: r - x };
    }
    for (let i = 0; i < a.length; ++i) {
        for (let j = 1; j < n; ++j) a[i][j] += a[i][j - 1];
        show("PREFIX", `Row ${i} now stores cumulative sums.`, () => ({
            plot: plot(i, 0, n - 1), rows: [["Target", [target], ["brass"]]]
        }));
    }
    for (let r = 0; r < n; ++r) {
        for (let l = 0; l <= r; ++l) {
            const hit = new Map([[0, 1]]);
            let acc = 0;
            for (let k = 0; k < a.length; ++k) {
                const sum = a[k][r] - (l ? a[k][l - 1] : 0);
                acc += sum;
                const matches = hit.get(acc - target) ?? 0;
                count += matches;
                hit.set(acc, (hit.get(acc) ?? 0) + 1);
                show(matches ? "MATCH" : "SCAN", `Columns ${l}–${r}, row ${k} · ${matches} earlier sums match.`, () => ({
                    plot: plot(k, l, r), rows: [
                        ["Row sum", [sum, "acc = " + acc], ["brass", "teal"]],
                        ["Look up", [`${acc} − (${target}) = ${acc - target}`]],
                        ["Count", ["+" + matches, count], ["teal", "emerald"]]
                    ]
                }));
            }
        }
    }
    return show("COMPLETE", "All column spans checked against row prefixes.", () => ({
        plot: plot(), rows: [["Target", [target]], ["Matches", [count], ["emerald"]]]
    }), count);
}

export default {
    id: 1074, title, stageOnly: true,
    subtitle: "Build row prefixes. For each column span, count earlier running sums that differ by the target.",
    fields: [
        {"key":"matrix","type":"text","label":"Matrix (JSON)","placeholder":"[[0,1,0],[1,1,1],[0,1,0]]"},
        {"key":"target","type":"number","label":"Target sum","placeholder":"0"}
    ],
    presets: [
        {"name":"Cross","input":{"matrix":"[[0,1,0],[1,1,1],[0,1,0]]","target":0}},
        {"name":"Cancellation","input":{"matrix":"[[1,-1],[-1,1]]","target":0}},
        {"name":"Repeated sums","input":{"matrix":"[[1,2,1],[2,1,2]]","target":3}}
    ],
    randomInput() {
        return { matrix: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => roll(5) - 2))), target: roll(7) - 3 };
    },
    code: `class Solution {
public:
    int numSubmatrixSumTarget(vector<vector<int>>& matrix, int target) {
        int m = matrix.size();
        int n = matrix[0].size();
        int cnt = 0;

        for (int i = 0; i < m; ++i)
            for (int j = 1; j < n; ++j)
                matrix[i][j] += matrix[i][j - 1];

        for (int r = 0; r < n; ++r)
           for (int l = 0; l <= r; ++l)
           {
               unordered_map<int, int> hit = {{0, 1}};
               int acc = 0;

               for (int k = 0; k < m; ++k)
               {
                   acc += matrix[k][r] - (l > 0 ? matrix[k][l - 1] : 0);
                   cnt += hit[acc - target];
                   ++hit[acc];
               }
           }

        return cnt;
    }
};`.split("\n"),
    trace
};
