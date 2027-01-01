import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "908. Smallest Range I";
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

function trace({ nums, k }) {
    if (!nums.length || [k, ...nums].some(v => !Number.isInteger(v) || v < 0 || v > 10000))
        throw Error("Use integers from 0 to 10000.");
    const show = playback(), a = [...nums].sort((x, y) => x - y);

    const low = a[0], high = a.at(-1), gap = high - low;
    const visible = a.length <= 10 ? a : [...a.slice(0, 4), "…", ...a.slice(-4)];
    const sorted = ["Sorted", visible, visible.map((_, i) =>
        i === 0 ? "teal" : i === visible.length - 1 ? "brass" : "neutral")];
    const bounds = ["Extremes", [low, high], ["teal", "brass"]];
    show("SORT", high + " − " + low + " = " + gap, () => [
        sorted, bounds, ["Gap", [gap], ["brass"]]
    ]);
    const twice = 2 * k;
    const reach = ["Reach", [low + " + " + k + " = " + (low + k), high + " − " + k + " = " + (high - k)], ["teal", "brass"]];
    show("ADJUST", "Together the endpoints can close up to " + twice + ".", () => [
        sorted, bounds, reach, ["2 × k", [twice]]
    ]);
    const score = Math.max(0, gap - twice);
    return show("COMPLETE", "max(0, " + gap + " − " + twice + ") = " + score, () => [
        sorted, reach, ["Score", [score], ["emerald"]]
    ], score);
}

export default {
    id: 908, title, stageOnly: true,
    subtitle: "Move the two extremes toward each other by up to k each. Overlapping intervals give a score of zero.",
    fields: [
        { key: "nums", type: "array", label: "Nonnegative integers", placeholder: "1,3,6" },
        { key: "k", type: "number", label: "Adjustment k", placeholder: "2" }
    ],
    presets: [
        { name: "Gap", input: {"nums":[1,3,6],"k":2} },
        { name: "Overlap", input: {"nums":[8,2,5],"k":4} },
        { name: "Single value", input: {"nums":[1],"k":0} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(21)), k: roll(7) };
    },
    code: `class Solution {
public:
    int smallestRangeI(vector<int>& nums, int k) {
        sort(nums.begin(), nums.end());
        int left = 0;
        int right = nums.size() - 1;
        int k2 = k * 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(0, nums[right] - nums[left] - k2);
    }
};`.split("\n"),
    trace
};
