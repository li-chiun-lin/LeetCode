import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "795. Number of Subarrays with Bounded Maximum";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 162 + state.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 112 : 176;
                state.forEach(([label, values, colors = []], row) => {
                    const y = 102 + row * 56;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / values.length;
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ nums, left, right }) {
    const show = playback();
    let l = -1, r = -1, total = 0, i = -1;
    function frame() {
        const start = Math.max(0, Math.min(i - 2, nums.length - 4));
        const part = nums.slice(start, start + 4);
        const indices = part.map((_, j) => start + j);
        return [
            ["Index", indices, indices.map(j => j === i ? "brass" : "neutral")],
            ["Values", part, indices.map(j => j === l ? "crimson" : l < j && j <= r ? "teal" : "neutral")],
            ["Bounds", [left, right]],
            ["Pointers", ["l = " + l, "r = " + r], ["crimson", "teal"]],
            ["Count", ["+" + (r - l), "Σ " + total], ["brass", "emerald"]]
        ];
    }
    show("START", "Teal marks valid starts for the gold index.", frame);
    for (let j = 0; j < nums.length; j++) {
        i = j;
        if (right < nums[i]) l = i;
        if (left <= nums[i]) r = i;
        total += r - l;
        show("EXTEND", "Add r − l = " + (r - l) + " subarrays ending at " + i + ".", frame);
    }
    return show("COMPLETE", total + " subarrays have a maximum in range.", frame, total);
}

export default {
    id: 795, title, stageOnly: true,
    subtitle: "Track the last value above right and the last value at least left. Their index difference counts valid starts.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"2,1,4,3"},
        {"key":"left","type":"number","label":"Lower bound","placeholder":"2"},
        {"key":"right","type":"number","label":"Upper bound","placeholder":"3"}
    ],
    presets: [
        {"name":"Barrier","input":{"nums":[2,1,4,3],"left":2,"right":3}},
        {"name":"Shared starts","input":{"nums":[2,3,1,1,4],"left":2,"right":3}},
        {"name":"Exact maximum","input":{"nums":[1,2,2,3],"left":2,"right":2}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(7)), left: 2, right: 4 };
    },
    code: `class Solution {
public:
    int numSubarrayBoundedMax(vector<int>& nums, int left, int right) {
        int ret = 0;
        int l = -1, r = -1;

        for (int i = 0; i < size(nums); ++i)
        {
            if (right < nums[i])
                l = i;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (left <= nums[i])
                r = i;

            ret += r - l;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
