import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1512. Number of Good Pairs";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ nums }) {
    const show = playback("Pair counts"), hist = new Map();
    let total = 0;
    function build(value, index) {
        return () => {
            const keys = [...hist.keys()].sort((a, b) => a - b);
            return [
                ["Input", nums, nums.map((x, i) => i === index ? "brass" : x === value && (index === undefined || i < index) ? "teal" : "neutral")],
                ["Value", keys, keys.map(x => x === value ? "brass" : "neutral")],
                ["Count", keys.map(x => hist.get(x)), keys.map(x => x === value ? "teal" : "neutral")],
                ["Pairs", [total], "emerald"]
            ];
        };
    }
    nums.forEach((x, i) => {
        hist.set(x, (hist.get(x) || 0) + 1);
        show("COUNT", "Found " + hist.get(x) + " copies of " + x, build(x, i));
    });
    for (const x of [...hist.keys()].sort((a, b) => a - b)) {
        const count = hist.get(x), pairs = count * (count - 1) / 2;
        total += pairs;
        show("COMBINE", count + " × " + (count - 1) + " ÷ 2 = " + pairs + " pairs", build(x));
    }
    return show("COMPLETE", total + " equal pairs with i < j", build(), total);
}

export default {
    id: 1512, title, stageOnly: true,
    subtitle: "Group equal values, then count each unordered pair once per group.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,2,3,1,1,3"}
    ],
    presets: [
        {"name":"Two groups","input":{"nums":[1,2,3,1,1,3]}},
        {"name":"All equal","input":{"nums":[1,1,1,1]}},
        {"name":"Distinct","input":{"nums":[1,2,3]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => 1 + roll(4)) };
    },
    code: `class Solution {
public:
    int numIdenticalPairs(vector<int>& nums) {
        map<int, int> hist;
        int ret = 0;
        
        for (int n : nums)
            ++ hist[n];
        
        for (auto &h : hist)
            ret += h.second * (h.second - 1) / 2;
        
        return ret;
    }
};`.split("\n"),
    trace
};
