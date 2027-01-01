import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1208. Get Equal Substrings Within Budget";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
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

export function trace({ s, t, maxCost }) {
    if (s.length !== t.length || !Number.isInteger(maxCost) || maxCost < 0)
        throw Error("Use equal lengths and a nonnegative integer budget.");
    const show = playback(), cost = [...s].map((_, i) => Math.abs(s.charCodeAt(i) - t.charCodeAt(i)));
    let j = 0, acc = 0, best = 0, start = 0;
    function rows(right, left = j, sum = acc) {
        const offset = Math.max(0, right - 11);
        const values = cost.slice(offset, offset + 12);
        const colors = values.map((_, k) => k + offset < left || k + offset > right ? "neutral"
            : sum > maxCost ? "crimson" : k + offset === right ? "brass" : "teal");
        return [
            ["Source", [...s.slice(offset, offset + 12)], colors, 44],
            ["Target", [...t.slice(offset, offset + 12)], colors, 44],
            ["Cost", values, colors, 44],
            ["Spent", [sum + " / " + maxCost], [sum > maxCost ? "crimson" : "teal"]],
            ["Length", [right - left + 1, "best " + best], ["brass", "emerald"]]
        ];
    }
    show("COSTS", "Compute the absolute difference at each index.", () => rows(-1));
    for (let i = 0; i < cost.length; i++) {
        acc += cost[i];
        show("EXTEND", "Include index " + i + " for " + cost[i] + " units.", () => rows(i));
        while (acc > maxCost) {
            acc -= cost[j++];
            show("SHRINK", "Drop index " + (j - 1) + " to save " + cost[j - 1] + " units.", () => rows(i));
        }
        if (i - j + 1 > best) {
            best = i - j + 1;
            start = j;
            show("NEW BEST", "Affordable window of length " + best, () => rows(i));
        }
    }
    const total = cost.slice(start, start + best).reduce((a, b) => a + b, 0);
    return show("COMPLETE", "Longest affordable length · " + best, () => rows(start + best - 1, start, total), best);
}

export default {
    id: 1208, title, stageOnly: true,
    subtitle: "Accumulate character costs and move the left edge until the window fits the budget.",
    fields: [
        {"key":"s","type":"text","label":"Source","placeholder":"abcd"},
        {"key":"t","type":"text","label":"Target","placeholder":"bcdf"},
        {"key":"maxCost","type":"number","label":"Budget","placeholder":"3"}
    ],
    presets: [
        {"name":"Shrink","input":{"s":"abcd","t":"bcdf","maxCost":3}},
        {"name":"No match","input":{"s":"abcd","t":"cdef","maxCost":0}},
        {"name":"Free letters","input":{"s":"abcd","t":"acde","maxCost":0}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 6 }, () => "abcdef"[roll(6)]).join("");
        return { s: word(), t: word(), maxCost: roll(10) };
    },
    code: `class Solution {
public:
    int equalSubstring(string s, string t, int maxCost) {
        int n = s.size();
        vector<int> cost(n);

        for (int i = 0; i < n; ++i)
            cost[i] = abs(s[i] - t[i]);

        int ret = 0;
        int j = 0;
        int acc = 0;

        for (int i = 0; i < n; ++i)
        {
            acc += cost[i];

            while (acc > maxCost)
                acc -= cost[j ++];

            ret = max(ret, i - j + 1);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
