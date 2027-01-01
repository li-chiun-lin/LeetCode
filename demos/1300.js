import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1300. Sum of Mutated Array Closest to Target";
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
                    const pitch = Math.min(230, space / columns);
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

function trace({ arr, target }) {
    const sorted = arr.slice().sort((a, b) => a - b), n = sorted.length;
    const show = playback();
    let i = 0, cap;
    function build() {
        const start = Math.max(0, i - 5), values = sorted.slice(start, start + 10);
        return [
            ["Sorted", values, values.map((_, j) => j + start < i ? "teal" : j + start === i ? "brass" : "neutral")],
            ["Left", [target + " target", n - i + " slots"], ["teal", "indigo"]],
            cap == null ? ["Threshold", i < n ? [sorted[i] + " × " + (n - i), sorted[i] * (n - i)] : []]
                : ["Capped", values.map(x => Math.min(x, cap)), values.map(x => x > cap ? "emerald" : "neutral")]
        ];
    }
    show("SORT", "Compare the remaining target with the threshold.", build);
    while (i < n && target > sorted[i] * (n - i)) {
        target -= sorted[i++];
        show("KEEP", "Keep " + sorted[i - 1] + " unchanged and subtract it.", build);
    }
    cap = i === n ? sorted[n - 1] : Math.round((target - 0.0001) / (n - i));
    return show("COMPLETE", i === n ? "Use the largest value · " + cap
        : "Round " + target + " / " + (n - i) + " with ties down · cap " + cap, build, cap);
}

export default {
    id: 1300, title, stageOnly: true,
    subtitle: "Sort the array and remove values below the remaining average. Round ties down.",
    fields: [
        {key: "arr",type: "array",label: "Array",placeholder: "4,9,3"},
        {key: "target",type: "number",label: "Target sum",placeholder: "10"}
    ],
    presets: [
        {name: "Between values",input: {arr: [4,9,3],target: 10}},
        {name: "Half tie",input: {arr: [8,9],target: 9}},
        {name: "Above total",input: {arr: [2,3,5],target: 20}}
    ],
    randomInput() {
        return { arr: Array.from({length: 6}, () => 1 + roll(15)), target: 1 + roll(55) };
    },
    trace,
    code: `class Solution {
public:
    int findBestValue(vector<int>& arr, int target) {
        sort(begin(arr), end(arr));
        int n = size(arr);
        int i = 0;

        while (i < n && target > arr[i] * (n - i))
            target -= arr[i ++];

        return i == n ? arr.back() : round((target - 0.0001) / (n - i));
    }
};`.split("\n")
};
