import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "910. Smallest Range II";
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

    const left = a[0] + k, right = a.at(-1) - k;
    let best = a.at(-1) - a[0], split = a.length;
    function build(i, low, high) {
        const indices = a.length <= 10 ? a.map((_, j) => j) :
            [...new Set([0, i - 2, i - 1, i, i + 1, a.length - 1])].filter(j => j >= 0 && j < a.length);
        const colors = indices.map(j => j < i ? "teal" : "brass");
        return [
            ["Index", indices],
            ["Sorted", indices.map(j => a[j]), colors],
            ["Shift", indices.map(j => (j < i ? "+" : "−") + k), colors],
            ["Adjusted", indices.map(j => a[j] + (j < i ? k : -k)), colors],
            ["Bounds", ["Min " + low, "Max " + high]],
            ["Range", [high - low, "Best " + best], ["brass", "emerald"]]
        ];
    }
    show("SORT", "A uniform shift preserves the original range.", () => build(split, left, a.at(-1) + k));
    for (let i = 1; i < a.length; ++i) {
        const high = Math.max(a[i - 1] + k, right);
        const low = Math.min(a[i] - k, left);
        if (high - low < best) {
            best = high - low;
            split = i;
        }
        show("SPLIT", "Raise the first " + i + " · lower the remaining " + (a.length - i) + ".", () => build(i, low, high));
    }
    const low = split === a.length ? left : Math.min(a[split] - k, left);
    return show("COMPLETE", "Minimum range · " + best, () => build(split, low, low + best), best);
}

export default {
    id: 910, title, stageOnly: true,
    subtitle: "Try every split of the sorted array. Add k on the left and subtract k on the right.",
    fields: [
        { key: "nums", type: "array", label: "Nonnegative integers", placeholder: "1,3,6" },
        { key: "k", type: "number", label: "Adjustment k", placeholder: "3" }
    ],
    presets: [
        { name: "Interior split", input: {"nums":[1,3,6],"k":3} },
        { name: "Two extremes", input: {"nums":[0,10],"k":2} },
        { name: "Uniform shift", input: {"nums":[5,5,5],"k":4} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(21)), k: roll(7) };
    },
    code: `class Solution {
public:
    int smallestRangeII(vector<int>& nums, int k) {
        sort(begin(nums), end(nums));
        int left = nums[0] + k;
        int right = nums.back() - k;
        int ans = nums.back() - nums[0];

        for (int i = 1; i < size(nums); ++i)
        {
            int ub = max(nums[i - 1] + k, right);
            int lb = min(nums[i] - k, left);

            ans = min(ans, ub - lb);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
