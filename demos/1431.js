import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1431. Kids With the Greatest Number of Candies";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ candies, extraCandies }) {
    if (!candies.length) throw Error("Enter candy counts.");
    const show = playback(), max = Math.max(...candies), result = [];
    let i = -1;
    function build() {
        const focus = candies.map((x, j) => j === i ? "brass" : x === max ? "teal" : "neutral");
        return [
            ["Candies", candies, focus],
            ["Bonus", [extraCandies, "Max " + max], ["brass", "teal"]],
            ["Totals", candies.map((x, j) => j < result.length ? x + extraCandies : "·"), focus],
            ["Result", candies.map((_, j) => result[j] ?? "·"), result.map(ok => ok ? "emerald" : "brass")]
        ];
    }
    show("MAXIMUM", "The largest pile has " + max + " candies.", build);
    for (i = 0; i < candies.length; ++i) {
        const ok = candies[i] + extraCandies >= max;
        result.push(ok);
        show("COMPARE", candies[i] + " + " + extraCandies + (ok ? " ≥ " : " < ") + max, build);
    }
    return show("COMPLETE", result.filter(Boolean).length + " children can reach the maximum.", build, result);
}

export default {
    id: 1431, title, stageOnly: true,
    subtitle: "Give each child the full bonus in turn. A tie with the original maximum counts.",
    fields: [
        {"key":"candies","type":"array","label":"Candies","placeholder":"2,3,5,1,3"},
        {"key":"extraCandies","type":"number","label":"Extra candies","placeholder":"3"}
    ],
    presets: [
        {"name":"Tie counts","input":{"candies":[2,3,5,1,3],"extraCandies":3}},
        {"name":"One leader","input":{"candies":[4,2,1,1,2],"extraCandies":1}},
        {"name":"Equal piles","input":{"candies":[3,3,3],"extraCandies":1}}
    ],
    randomInput() {
        return { candies: Array.from({ length: 6 }, () => 1 + roll(10)), extraCandies: 1 + roll(5) };
    },
    code: `class Solution {
public:
    vector<bool> kidsWithCandies(vector<int>& candies, int extraCandies) {
        vector<bool> ret(candies.size());
        int m = *max_element(begin(candies), end(candies));

        for (int i = 0; i < candies.size(); ++i)
            ret[i] = candies[i] + extraCandies >= m;

        return ret;
    }
};`.split("\n"),
    trace
};
