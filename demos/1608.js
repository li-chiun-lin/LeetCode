import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1608. Special Array With X Elements Greater Than or Equal X";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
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

function trace({ nums }) {
    const show = playback();
    if (!nums.length || nums.some(x => !Number.isInteger(x) || x < 0))
        throw Error("Enter nonnegative integers.");
    const hit = new Map();
    for (const x of nums) hit.set(x, (hit.get(x) || 0) + 1);
    const values = [...hit.keys()].sort((a, b) => b - a);
    let bound = values[0], acc = 0;
    const build = () => [
        ["Values", values, values.map(x => x === bound ? "brass" : x > bound ? "teal" : "neutral")],
        ["Frequency", values.map(x => hit.get(x)), values.map(x => x === bound ? "brass" : "neutral")],
        ["x", [bound], ["brass"]],
        ["At least", nums.filter(x => x >= bound), nums.filter(x => x >= bound).map(() => "teal")],
        ["Count", [acc], ["teal"]]
    ];
    while (bound) {
        acc += hit.get(bound) || 0;
        if (acc === bound) return show("MATCH", "Exactly " + acc + " values are >= " + bound, build, bound);
        show("COUNT", acc + " values are >= " + bound, build);
        bound--;
    }
    return show("COMPLETE", "No positive threshold matches.", () => [
        ["Numbers", nums], ["Result", [-1], ["crimson"]]
    ], -1);
}

export default {
    id: 1608, title, stageOnly: true,
    subtitle: "Scan positive thresholds downward. Add the frequency at each threshold to the running count.",
    fields: [
        {"key":"nums","type":"array","label":"Nonnegative integers","placeholder":"3,5"}
    ],
    presets: [
        {"name":"Missing threshold","input":{"nums":[3,5]}},
        {"name":"Only zeros","input":{"nums":[0,0]}},
        {"name":"Repeated values","input":{"nums":[0,4,3,0,4]}},
        {"name":"No match","input":{"nums":[1,1,1]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(9)) };
    },
    code: `class Solution {
public:
    int specialArray(vector<int>& nums) {
        int n = nums.size();
        map<int, int> hit;
        int acc = 0;

        for (int x : nums)
            ++hit[x];

        int bound = hit.rbegin()->first;

        while (bound)
        {
            acc += hit[bound];

            if (acc == bound)
                return bound;

            -- bound;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
