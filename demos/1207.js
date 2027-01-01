import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1207. Unique Number of Occurrences";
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

export function trace({ arr }) {
    const show = playback(), hit = new Map(), counts = new Set();
    function rows(key) {
        const keys = [...hit.keys()].sort((a, b) => a - b);
        const start = Math.max(0, keys.indexOf(key) - 5);
        const visible = keys.slice(start, start + 10);
        const colors = visible.map(k => k === key ? "brass" : "neutral");
        return [
            ["Value", visible, colors, 50],
            ["Frequency", visible.map(k => hit.get(k)), colors, 50],
            ["Count set", [...counts].slice(-10), Array(10).fill("teal")],
            ["Sizes", ["keys " + hit.size, "counts " + counts.size], ["indigo", "teal"]]
        ];
    }
    for (const a of arr) {
        hit.set(a, (hit.get(a) ?? 0) + 1);
        show("COUNT", "Increment the frequency of " + a, () => rows(a));
    }
    for (const key of [...hit.keys()].sort((a, b) => a - b)) {
        const freq = hit.get(key), repeated = counts.has(freq);
        counts.add(freq);
        show(repeated ? "COLLISION" : "INSERT", "Frequency " + freq + (repeated ? " is already present." : " enters the set."), () => rows(key));
    }
    const unique = counts.size === hit.size;
    return show("COMPLETE", unique ? "Every frequency is unique → true" : "Some keys share a frequency → false", () => rows(), unique);
}

export default {
    id: 1207, title, stageOnly: true,
    subtitle: "Count each value, then compare the number of distinct counts with the number of keys.",
    fields: [
        {"key":"arr","type":"array","label":"Integers","placeholder":"1,2,2,1,1,3"}
    ],
    presets: [
        {"name":"Unique","input":{"arr":[1,2,2,1,1,3]}},
        {"name":"Collision","input":{"arr":[1,2]}},
        {"name":"Negative keys","input":{"arr":[-3,0,1,-3,1,1]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 9 }, () => roll(4) - 2) };
    },
    code: `class Solution {
public:
    bool uniqueOccurrences(vector<int>& arr) {
        map<int, int> hit;

        for (int a : arr)
            ++ hit[a];

        set<int> s;

        for (auto &p : hit)
            s.insert(p.second);

        return s.size() == hit.size();
    }
};`.split("\n"),
    trace
};
