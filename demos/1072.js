import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1072. Flip Columns For Maximum Number of Equal Rows";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

export function trace({ matrix }) {
    const a = typeof matrix === "string" ? JSON.parse(matrix) : structuredClone(matrix);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length && row.length === a[0].length && row.every(x => x === 0 || x === 1)))
        throw Error("Enter a rectangular binary matrix.");
    const show = playback(), hit = new Map();
    let best = 0, winner = "";
    function count(row, i, flipped) {
        const key = row.join("");
        hit.set(key, (hit.get(key) ?? 0) + 1);
        show(flipped ? "COMPLEMENT" : "ROW", `Mask makes row ${i} all ${flipped ? "ones" : "zeros"}.`, () => [
            ["Row " + i, row.slice(0, 10).map(x => flipped ? 1 - x : x)],
            ["Flip mask", row.slice(0, 10), row.slice(0, 10).map(x => x ? "brass" : "neutral")],
            ["Hits", [key, hit.get(key)], ["indigo", "teal"]]
        ]);
    }
    a.forEach((row, i) => {
        count(row, i, false);
        for (let j = 0; j < row.length; ++j) row[j] = 1 - row[j];
        count(row, i, true);
    });
    const ranking = key => [
        ["Mask", [key, hit.get(key)], ["brass", "teal"]],
        ["Best", [winner, best], ["emerald", "emerald"]]
    ];
    for (const key of [...hit.keys()].sort()) {
        if (hit.get(key) > best) {
            best = hit.get(key);
            winner = key;
        }
        show("COMPARE", "Keep the highest frequency seen so far.", () => ranking(key));
    }
    return show("COMPLETE", `${best} rows become uniform.`, () => [
        ["Flip mask", [winner], ["brass"]], ["Rows", [best], ["emerald"]]
    ], best);
}

export default {
    id: 1072, title, stageOnly: true,
    subtitle: "Count each row and its complement as flip masks. The most frequent mask makes the most rows uniform.",
    fields: [
        {"key":"matrix","type":"text","label":"Binary matrix (JSON)","placeholder":"[[0,1],[1,0],[0,1]]"}
    ],
    presets: [
        {"name":"Complements","input":{"matrix":"[[0,1],[1,0],[0,1]]"}},
        {"name":"Mixed masks","input":{"matrix":"[[0,0,0],[0,0,1],[1,1,0]]"}},
        {"name":"One column","input":{"matrix":"[[1],[0],[0]]"}}
    ],
    randomInput() {
        return { matrix: JSON.stringify(Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => roll(2)))) };
    },
    code: `class Solution {
public:
    int maxEqualRowsAfterFlips(vector<vector<int>>& matrix) {
        map<vector<int>, int> hit;

        for (auto& v : matrix)
        {
            ++ hit[v];

            for (auto& c : v)
                c = 1 - c;

            ++ hit[v];
        }

        int ret = 0;

        for (auto& h : hit)
            ret = max(ret, h.second);

        return ret;
    }
};`.split("\n"),
    trace
};
