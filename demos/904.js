import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "904. Fruit Into Baskets";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ fruits }) {
    if (!fruits.length || fruits.some(v => !Number.isInteger(v) || v < 0 || v >= fruits.length))
        throw Error("Use fruit types from 0 to the number of trees minus one.");
    const show = playback(), hit = new Map();
    let left = 0, right = 0, best = 0, bestStart = 0;
    function build() {
        const start = Math.max(0, right - 9);
        const trees = fruits.slice(start, start + 10);
        return [
            ["Tree", trees.map((_, i) => start + i)],
            ["Fruit", trees, trees.map((_, i) => start + i === right ? "brass" :
                start + i >= left && start + i < right ? "teal" : "neutral")],
            ["Counts", [...hit].map(([v, count]) => v + " × " + count), ["teal", "teal", "crimson"]],
            ["Window", [left + "…" + right, "Best " + best], ["brass", "emerald"]]
        ];
    }
    for (; right < fruits.length; ++right) {
        const fruit = fruits[right];
        hit.set(fruit, (hit.get(fruit) ?? 0) + 1);
        show("PICK", "Add type " + fruit + " from tree " + right + ".", build);
        while (hit.size > 2) {
            const old = fruits[left++];
            hit.set(old, hit.get(old) - 1);
            if (!hit.get(old)) hit.delete(old);
            show("SHRINK", "Remove type " + old + " from tree " + (left - 1) + ".", build);
        }
        if (right - left + 1 > best) {
            best = right - left + 1;
            bestStart = left;
        }
        show("COMPARE", "This window holds " + (right - left + 1) + " fruits.", build);
    }
    return show("COMPLETE", "Best run starts at tree " + bestStart + ".", () => [
        ["Fruit", fruits.slice(bestStart, bestStart + Math.min(best, 10))],
        ["Picked", [best], ["emerald"]]
    ], best);
}

export default {
    id: 904, title, stageOnly: true,
    subtitle: "Expand the window by one tree and remove fruit from the left until two baskets suffice.",
    fields: [
        { key: "fruits", type: "array", label: "Fruit types", placeholder: "1,2,1,0,0" }
    ],
    presets: [
        { name: "Third type", input: {"fruits":[1,2,1,0,0]} },
        { name: "Two baskets", input: {"fruits":[0,1,0,1]} },
        { name: "Long run", input: {"fruits":[3,3,3,1,2,1,1,2]} }
    ],
    randomInput() {
        return { fruits: Array.from({ length: 8 }, () => roll(4)) };
    },
    code: `class Solution {
public:
    int totalFruit(vector<int>& fruits) {
        map<int, int> hit;
        int ans = 0;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < fruits.size(); ++i)
        {
            ++ hit[fruits[i]];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (hit.size() > 2)
            {
                if (-- hit[fruits[j]] == 0)
                    hit.erase(fruits[j]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ++ j;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ans = max(ans, i - j + 1);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
    trace
};
