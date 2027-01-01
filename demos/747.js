import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "747. Largest Number At Least Twice of Others";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, row, pill }, { values, start, peak, current, max, comparison }) {
    pill(mid, 108, 270, "Max " + max + " at index " + peak, "brass");
    row(171, values, i => start + i === peak ? "brass" : start + i === current ? "teal" : "neutral", 46);
    row(228, values.map((_, i) => start + i), () => "indigo");
    pill(mid, 300, 300, comparison, "teal");
}

function trace({ nums }, byIndex) {
    const { show, finish } = playback();
    let peak = 0;
    const frame = (current, comparison) => () => {
        const start = Math.max(0, Math.min(current - 3, nums.length - 7));
        return { values: nums.slice(start, start + 7), start, peak, current, max: nums[peak], comparison };
    };
    for (let i = 1; i < nums.length; ++i) {
        if (nums[peak] < nums[i]) peak = i;
        show("MAXIMUM", "Largest through index " + i + " is " + nums[peak] + ".", frame(i, "Inspect " + nums[i]));
    }
    for (const [i, x] of nums.entries()) {
        if (byIndex ? i === peak : x === nums[peak]) continue;
        const fails = 2 * x > nums[peak];
        const snapshot = frame(i, "2 × " + x + (fails ? " > " : " ≤ ") + nums[peak]);
        show("DOUBLE", "Check the rival at index " + i + ".", snapshot);
        if (fails) return finish(-1, "The rival is too large. Return -1.", snapshot);
    }
    return finish(peak, "Dominant index = " + peak, frame(peak, "All rivals passed"));
}

export default {
    id: 747, title, stageOnly: true,
    subtitle: "Find the largest number and test whether it dominates every other value.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"3,6,1,0"}
    ],
    presets: [
        {"name":"Exactly twice","input":{"nums":[3,6,1,0]}},
        {"name":"Close rival","input":{"nums":[1,2,3,4]}},
        {"name":"Zero rival","input":{"nums":[0,8]}}
    ],
    randomInput() {
        const peak = roll(6);
        return { nums: Array.from({ length: 6 }, (_, i) => i === peak ? 20 : roll(17)) };
    },
    approaches: [{
        name: "C++ · max_element",
        subtitle: "Skip values equal to the maximum.",
        code: `class Solution {
public:
    int dominantIndex(vector<int>& nums) {
        auto max_e = max_element(begin(nums), end(nums));

        for (int x : nums)
            if (x != *max_e && x * 2 > *max_e)
                return -1;

        return max_e - begin(nums);
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C · Index scan",
        subtitle: "Track the largest index and skip only that position.",
        code: `int dominantIndex(int* nums, int numsSize){
    int max = 0;

    for (int i = 1; i < numsSize; ++i)
        if (nums[max] < nums[i])
            max = i;

    for (int i = 0; i < numsSize; ++i)
        if (i != max && nums[max] < 2 * nums[i])
            return -1;

    return max;
}`.split("\n"),
        trace: input => trace(input, true)
    }]
};
