import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1354. Construct Target Array With Multiple Sums";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

function siftDown(heap, i = 0) {
    while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && heap[j + 1] > heap[j]) j++;
        if (heap[i] >= heap[j]) break;
        [heap[i], heap[j]] = [heap[j], heap[i]];
        i = j;
    }
}

export function trace({ target }) {
    if (!target.length || !target.every(x => Number.isInteger(x) && x > 0 && x <= 1e9))
        throw Error("Enter positive integers up to one billion.");
    const show = playback(), heap = [...target];
    let sum = heap.reduce((a, b) => a + b, 0);
    for (let i = (heap.length >> 1) - 1; i >= 0; i--) siftDown(heap, i);
    let rest, reduction;
    const build = () => ["Running sum " + sum,
        ["Max heap", heap.slice(0, 8), ["brass"]],
        ["Other sum", rest === undefined ? [] : [rest], ["indigo"]],
        ["Reduction", reduction ? [reduction] : [], ["teal"]]
    ];
    show("HEAPIFY", "Place the largest target value at the root.", build);
    while (heap[0] !== 1) {
        const t = heap[0];
        sum -= t;
        rest = sum;
        reduction = "";
        if (t <= sum || sum < 1)
            return show("IMPOSSIBLE", "Need 0 < other sum < maximum · false", build, false);
        const r = t % sum;
        reduction = t + " % " + sum + " = " + r;
        sum += r;
        heap[0] = r || sum;
        siftDown(heap);
        show("REVERSE", r ? "Replace the maximum with the remainder."
            : "Zero remainder · reinsert the other sum.", build);
    }
    return show("COMPLETE", "Every heap value is one · true", build, true);
}

export default {
    id: 1354, title, stageOnly: true,
    subtitle: "Undo repeated additions by reducing the largest value modulo the sum of its peers.",
    fields: [
        {key: "target", type: "array", label: "Target values"}
    ],
    presets: [
        {name: "Reverse steps", input: {target: [9,3,5]}},
        {name: "Too small", input: {target: [1,1,1,2]}},
        {name: "Other sum is one", input: {target: [8,1]}},
        {name: "Single value", input: {target: [2]}}
    ],
    randomInput() {
        const target = Array(2 + roll(4)).fill(1);
        for (let i = 0; i < 5; i++) target[roll(target.length)] = target.reduce((a, b) => a + b);
        if (roll(2)) target[0]++;
        return { target };
    },
    code: `class Solution {
public:
    bool isPossible(vector<int>& target) {
        long long sum = accumulate(begin(target), end(target), 0L);
        priority_queue<int> pq(begin(target), end(target));

        while (pq.top() != 1)
        {
            int t = pq.top();

            sum -= t;

            if (t <= sum || sum < 1)
                return false;

            t %= sum;
            sum += t;

            pq.pop();
            pq.push(t ? t : sum);
        }

        return true;
    }
};`.split("\n"),
    trace
};
