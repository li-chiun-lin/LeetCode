import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1049. Last Stone Weight II";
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

function trace({ stones }) {
    const show = playback();
    let totals = new Set([0]);
    function nearZero(set) {
        const sorted = [...set].sort((a, b) => a - b);
        if (sorted.length <= 9) return sorted;
        return sorted.slice(Math.max(0, Math.floor((sorted.length - 9) / 2)), Math.floor((sorted.length + 9) / 2));
    }
    for (const x of stones) {
        const next = new Set();
        for (const y of totals) {
            next.add(y - x);
            next.add(y + x);
        }
        show("SPLIT", "Add and subtract " + x + " from every previous total.", () => [
            ["Before", nearZero(totals)], ["Choices", ["−" + x, "+" + x], ["brass", "teal"]],
            ["Near zero", nearZero(next), nearZero(next).map(v => v < 0 ? "brass" : v ? "teal" : "emerald")],
            ["Distinct", [next.size]]
        ]);
        totals = next;
    }
    let closest = Infinity;
    for (const v of [...totals].sort((a, b) => a - b)) {
        if (Math.abs(v) < Math.abs(closest)) closest = v;
    }
    const result = Math.abs(closest), values = nearZero(totals);
    return show("COMPLETE", "Smallest remaining weight · " + result, () => [
        ["Near zero", values, values.map(v => v === closest ? "emerald" : "neutral")],
        ["Absolute", ["|" + closest + "| = " + result], ["emerald"]]
    ], result);
}

export default {
    id: 1049, title, stageOnly: true,
    subtitle: "Build all signed totals, then choose the one closest to zero.",
    fields: [
        {"key":"stones","type":"array","label":"Stone weights","placeholder":"2,7,4,1,8,1"}
    ],
    presets: [
        {"name":"Close split","input":{"stones":[2,7,4,1,8,1]}},
        {"name":"Perfect balance","input":{"stones":[1,2,3]}},
        {"name":"Uneven","input":{"stones":[31,26,33,21,40]}}
    ],
    randomInput() {
        return { stones: Array.from({ length: 4 + roll(5) }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    int lastStoneWeightII(vector<int>& stones) {
        set<int> s1 = {0};

        for (auto x : stones)
        {
            set<int> s2;

            for (auto y : s1)
            {
                s2.insert(y - x);
                s2.insert(y + x);
            }

            swap(s1, s2);
        }

        return abs(*min_element(begin(s1), end(s1), [](int a, int b)
        {
            return abs(a) < abs(b);
        }));
    }
};`.split("\n"),
    trace
};
