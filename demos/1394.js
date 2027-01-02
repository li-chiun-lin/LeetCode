import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1394. Find Lucky Integer in an Array";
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

function trace({ arr }) {
    const show = playback(), counts = new Map();
    let best = -1;
    function build(x, pos) {
        const keys = [...counts.keys()].sort((a, b) => a - b);
        const tones = keys.map(k => k === x ? "brass" : k === best ? "emerald" : "neutral");
        return [
            ["Input", arr, arr.map((_, i) => i === pos ? "brass" : "neutral")],
            ["Value", keys, tones],
            ["Count", keys.map(k => counts.get(k)), tones],
            ["Largest", [best], ["emerald"]]
        ];
    }
    arr.forEach((x, i) => {
        counts.set(x, (counts.get(x) || 0) + 1);
        show("COUNT", "Frequency of " + x + " rises to " + counts.get(x) + ".", () => build(x, i));
    });
    for (const x of [...counts.keys()].sort((a, b) => a - b)) {
        const lucky = x === counts.get(x);
        if (lucky) best = Math.max(best, x);
        show(lucky ? "LUCKY" : "SKIP", x + (lucky ? " = " : " ≠ ") + counts.get(x), () => build(x));
    }
    return show("COMPLETE", best < 0 ? "No lucky value. Return -1." : "Largest lucky value = " + best, build, best);
}

export default {
    id: 1394, title, stageOnly: true,
    subtitle: "Count each value, then scan the sorted keys for the largest value equal to its count.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,2,2,3,3,3"}
    ],
    presets: [
        {"name":"Three matches","input":{"arr":[1,2,2,3,3,3]}},
        {"name":"None","input":{"arr":[2,2,2,3,3]}},
        {"name":"One match","input":{"arr":[2,2,3,4]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => 1 + roll(5)) };
    },
    code: `class Solution {
public:
    // Returns the largest "lucky" integer in the array:
    // A lucky integer is one where its value equals its frequency in the array.
    int findLucky(vector<int>& arr) {
        map<int, int> frequencyMap;

        // Count the frequency of each number in the array
        for (int num : arr) {
            ++frequencyMap[num];
        }

        int largestLucky = -1;

        // Iterate over the frequency map to find the largest lucky integer
        for (const auto& [number, count] : frequencyMap) {
            if (number == count) {
                largestLucky = max(largestLucky, number);
            }
        }

        return largestLucky;
    }
};`.split("\n"),
    trace
};
