import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1338. Reduce Array Size to The Half";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function trace({ arr }) {
    const show = playback(), hit = new Map(), vec = [];
    let total = arr.length, s = 0;
    const half = Math.floor(total / 2);
    function build() {
        const entries = [...hit].slice(0, 5);
        const tail = vec.slice(-5);
        return { caption: "Target ≤ " + half, rows: [
            ["Value", entries.map(p => p[0]), "indigo"],
            ["Original", entries.map(p => p[1]), "teal"],
            ["Sizes", tail, tail.map((_, i) => i === tail.length - 1 && total > half ? "brass" : "neutral")],
            ["Remaining", [total], total <= half ? "emerald" : "brass"],
            ["Set size", [s], "emerald"]
        ] };
    }
    for (const x of arr) {
        hit.set(x, (hit.get(x) ?? 0) + 1);
        show("COUNT", "Value " + x + " has appeared " + hit.get(x) + " times.", build);
    }
    for (const count of hit.values()) vec.push(count);
    vec.sort((a, b) => a - b);
    show("SORT", "The largest remaining group is on the right.", build);
    while (total > half) {
        const size = vec.pop();
        total -= size;
        s++;
        show("REMOVE", "Remove " + size + " copies together · " + total + " remain.", build);
    }
    return show("COMPLETE", "Minimum set size · " + s, build, s);
}

export default {
    id: 1338, title, stageOnly: true,
    subtitle: "Count occurrences, sort frequencies, and remove the largest group until at most half remain.",
    fields: [
        { key: "arr", type: "array", label: "Values" }
    ],
    presets: [
        { name: "Several groups", input: { arr: [3,3,3,3,5,5,5,2,2,7] } },
        { name: "One group", input: { arr: [7,7,7,7] } },
        { name: "Distinct", input: { arr: [1,2,3,4,5,6] } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 12 }, () => 1 + roll(5)) };
    },
    trace,
    code: `class Solution {
public:
    int minSetSize(vector<int>& arr) {
        map<int, int> hit;
        vector<int> vec;

        for (int x : arr)
            ++ hit[x];

        for (auto &p : hit)
            vec.push_back(p.second);

        sort(begin(vec), end(vec));

        int total = arr.size();
        int half = arr.size() / 2;
        int s = 0;

        while (total > half)
        {
            total -= vec.back();
            vec.pop_back();
            ++ s;
        }

        return s;
    }
};`.split("\n")
};
