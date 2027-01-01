import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1011. Capacity To Ship Packages Within D Days";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ weights, days }) {
    const show = playback();
    let l = Math.max(...weights), r = weights.reduce((a, b) => a + b, 0);
    function valid(cap) {
        let d = 1, sum = 0;
        const trips = [];
        for (const w of weights) {
            if (sum + w > cap) {
                sum = 0;
                d++;
            }
            sum += w;
            if (trips.length < 10) trips.push(d);
        }
        const colors = trips.map(day => day > days ? "crimson" : day % 2 ? "teal" : "indigo");
        const rows = [
            ["Search", ["L " + l, "Try " + cap, "R " + r], ["neutral", "brass"]],
            [weights.length > 10 ? "First 10" : "Weight", weights.slice(0, 10), colors],
            ["Day", trips, colors],
            ["Days", [d + " needed", days + " allowed"], [d > days ? "crimson" : "emerald"]]
        ];
        return { d, rows };
    }
    while (l < r) {
        const m = l + Math.floor((r - l) / 2);
        const { d, rows } = valid(m);
        show("TEST LOAD", d > days ? "Too many days. Raise L to " + (m + 1) + "."
            : "The load fits. Lower R to " + m + ".", () => rows);
        if (d > days) l = m + 1;
        else r = m;
    }
    return show("COMPLETE", "Minimum capacity · " + l, () => valid(l).rows, l);
}

export default {
    id: 1011, title, stageOnly: true,
    subtitle: "Test each capacity by loading packages in order. Keep the smallest feasible upper bound.",
    fields: [
        {"key":"weights","type":"array","label":"Package weights","placeholder":"1,2,3,4,5,6,7,8,9,10"},
        {"key":"days","type":"number","label":"Days","placeholder":"5"}
    ],
    presets: [
        {"name":"Five days","input":{"weights":[1,2,3,4,5,6,7,8,9,10],"days":5}},
        {"name":"Heavy first","input":{"weights":[6,2,3,1],"days":3}},
        {"name":"One trip","input":{"weights":[2,4,3],"days":1}}
    ],
    randomInput() {
        const weights = Array.from({ length: 4 + roll(6) }, () => 1 + roll(9));
        return { weights, days: 1 + roll(weights.length) };
    },
    code: `class Solution {
    int valid(vector<int>& weights, int cap)
    {
        int d = 1;
        int sum = 0;

        for (int w : weights)
        {
            if (sum + w > cap)
            {
                sum = 0;
                ++ d;
            }

            sum += w;
        }

        return d;
    }

public:
    int shipWithinDays(vector<int>& weights, int days) {
        int r = accumulate(begin(weights), end(weights), 0);
        int l = *max_element(begin(weights), end(weights));
        int m = 0;
        int d = 0;

        while (l < r)
        {
            m = l + (r - l) / 2;
            d = valid(weights, m);

            if (d > days)
                l = m + 1;
            else
                r = m;
        }

        return l;
    }
};`.split("\n"),
    trace
};
