import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1253. Reconstruct a 2-Row Binary Matrix";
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
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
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
                    const pitch = space / columns;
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

function trace({ upper, lower, colsum }) {
    if (![upper, lower].every(x => Number.isInteger(x) && x >= 0) || !colsum.every(x => [0, 1, 2].includes(x)))
        throw Error("Use nonnegative row sums and column sums from 0 to 2.");
    const show = playback(), matrix = [Array(colsum.length).fill(0), Array(colsum.length).fill(0)];
    function build(i) {
        const start = Math.max(0, Math.min(i - 5, colsum.length - 12));
        const cols = colsum.slice(start, start + 12);
        const colors = cols.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral");
        return [
            ["Column Σ", cols, colors],
            ...matrix.map((row, r) => [r ? "Lower" : "Upper", cols.map((_, j) => start + j <= i ? row[start + j] : "·"), colors]),
            ["Needed", ["Top " + upper, "Bottom " + lower], [upper < 0 ? "crimson" : "indigo", lower < 0 ? "crimson" : "indigo"]]
        ];
    }
    for (let i = 0; i < colsum.length; i++) {
        const x = colsum[i], tie = upper === lower;
        matrix[0][i] = Number(x === 2 || (x === 1 && upper > lower));
        upper -= matrix[0][i];
        matrix[1][i] = Number(x === 2 || (x === 1 && !matrix[0][i]));
        lower -= matrix[1][i];
        show("COLUMN " + i, x === 2 ? "Both rows need a one here." : !x ? "Leave both entries zero."
            : tie ? "Equal needs. Give the one to the lower row."
            : "Give the one to the " + (matrix[0][i] ? "upper" : "lower") + " row.", () => build(i));
    }
    const ok = upper === 0 && lower === 0;
    return show("COMPLETE", ok ? "Both row sums are satisfied." : "Unmet row sums. Return [].",
        () => build(colsum.length), ok ? matrix : []);
}

export default {
    id: 1253, title, stageOnly: true,
    subtitle: "Fill both rows for a two. For a one, favor the larger remaining sum and break ties downward.",
    fields: [
        {"key":"upper","type":"number","label":"Upper sum","placeholder":"2"},
        {"key":"lower","type":"number","label":"Lower sum","placeholder":"1"},
        {"key":"colsum","type":"array","label":"Column sums","placeholder":"1,1,1"}
    ],
    presets: [
        {"name":"Tie break","input":{"upper":2,"lower":1,"colsum":[1,1,1]}},
        {"name":"Forced columns","input":{"upper":3,"lower":2,"colsum":[2,0,1,2]}},
        {"name":"Impossible","input":{"upper":1,"lower":3,"colsum":[2,2,0]}}
    ],
    randomInput() {
        const colsum = Array.from({ length: 7 }, () => roll(3));
        const upper = colsum.filter(x => x === 2 || (x === 1 && roll(2))).length;
        return { upper, lower: colsum.reduce((a, b) => a + b, 0) - upper, colsum };
    },
    code: `class Solution {
public:
    vector<vector<int>> reconstructMatrix(int upper, int lower, vector<int>& colsum) {
        int n = colsum.size();
        vector<vector<int>> ret(2, vector<int>(n));

        for (int i = 0; i < n; ++i)
        {
            upper -= ret[0][i] = colsum[i] == 2 || (colsum[i] == 1 && upper > lower);
            lower -= ret[1][i] = colsum[i] == 2 || (colsum[i] == 1 && ret[0][i] == 0);
        }

        return (upper == 0 && lower == 0) ? ret : vector<vector<int>>();
    }
};`.split("\n"),
    trace
};
