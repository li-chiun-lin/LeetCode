import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "986. Interval List Intersections";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result, pair) {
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
                let top = pair ? 174 : 78;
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
                if (pair) {
                    const lo = Math.min(pair[0][0], pair[1][0]);
                    const hi = Math.max(pair[0][1], pair[1][1]);
                    const x = t => 36 + (width - 72) * (t - lo) / (hi - lo || 1);
                    pair.forEach(([a, b], i) => {
                        if (a > b) return;
                        const tone = [TONES.brass, TONES.indigo, TONES.teal][i];
                        drawCard(svg, x(a) - 4, 84 + i * 28, x(b) - x(a) + 8, 14,
                            tone.border, 1, tone.glow, 6);
                    });
                }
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

function trace({ firstList, secondList }) {
    const f = JSON.parse(firstList), s = JSON.parse(secondList);
    const show = playback(), result = [];
    const format = pair => "[" + pair.join(", ") + "]";
    const hits = () => [result.length > 4 ? "Last 4" : "Hits", result.slice(-4).map(format)];
    let i = 0, j = 0;
    while (i < f.length && j < s.length) {
        const a = Math.max(f[i][0], s[j][0]);
        const b = Math.min(f[i][1], s[j][1]);
        if (a <= b) result.push([a, b]);
        const advanceFirst = f[i][1] < s[j][1];
        show(a <= b ? "INTERSECT" : "GAP", advanceFirst ? "First ends earlier. Advance i."
            : "Second ends earlier or ties. Advance j.", () => [
            ["i = " + i, [format(f[i])], ["brass"]],
            ["j = " + j, [format(s[j])], ["indigo"]],
            ["Bounds", [a + (a <= b ? " ≤ " : " > ") + b], [a <= b ? "teal" : "crimson"]],
            hits()
        ], undefined, [f[i], s[j], [a, b]]);
        if (advanceFirst) i++;
        else j++;
    }
    return show("COMPLETE", "One list is exhausted.", () => [
        ["Found", [result.length], ["emerald"]], hits()
    ], result);
}

export default {
    id: 986, title, stageOnly: true,
    subtitle: "Compare closed intervals and advance the list whose current interval ends first.",
    fields: [
        {"key":"firstList","type":"text","label":"First intervals (JSON)","placeholder":"[[0,2],[5,10],[13,23],[24,25]]"},
        {"key":"secondList","type":"text","label":"Second intervals (JSON)","placeholder":"[[1,5],[8,12],[15,24],[25,26]]"}
    ],
    presets: [
        {"name":"Overlap","input":{"firstList":"[[0,2],[5,10],[13,23],[24,25]]","secondList":"[[1,5],[8,12],[15,24],[25,26]]"}},
        {"name":"Touching","input":{"firstList":"[[1,3]]","secondList":"[[3,7]]"}},
        {"name":"Gap","input":{"firstList":"[[1,2]]","secondList":"[[4,6]]"}},
        {"name":"Empty","input":{"firstList":"[]","secondList":"[[1,5]]"}}
    ],
    randomInput() {
        const list = () => JSON.stringify(Array.from({ length: 4 }, (_, i) => {
            const start = i * 6 + roll(3);
            return [start, start + 1 + roll(3)];
        }));
        return { firstList: list(), secondList: list() };
    },
    code: `class Solution {
public:
    vector<vector<int>> intervalIntersection(vector<vector<int>>& f, vector<vector<int>>& s) {
        vector<vector<int>> ret;
        int i = 0;
        int j = 0;
        int a = 0;
        int b = 0;

        while (i < f.size() && j < s.size())
        {
            a = max(f[i][0], s[j][0]);
            b = min(f[i][1], s[j][1]);

            if (a <= b)
                ret.push_back({a, b});

            if (f[i][1] < s[j][1])
                ++ i;
            else
                ++ j;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
