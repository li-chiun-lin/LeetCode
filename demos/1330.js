import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1330. Reverse Subarray To Maximize Array Value";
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
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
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

function trace({ nums }) {
    const show = playback();
    let sum = 0, ans = 0, min2 = 1e7, max2 = -1e7, i = 1;
    function build() {
        const start = Math.max(0, Math.min(i - 4, nums.length - 8));
        const values = nums.slice(start, start + 8);
        return { caption: "Boundary gains", rows: [
            ["From " + start, values, values.map((_, k) => [i - 1, i].includes(k + start) ? "brass" : "neutral")],
            ["Base sum", [sum], "teal"],
            ["Extremes", ["min high " + (min2 === 1e7 ? "–" : min2), "max low " + (max2 === -1e7 ? "–" : max2)], "indigo"],
            ["Gain", ["end " + ans, "inside " + Math.max(0, 2 * (max2 - min2))], "emerald"]
        ] };
    }
    for (; i < nums.length; i++) {
        const a = nums[i - 1], b = nums[i], ab = Math.abs(a - b);
        sum += ab;
        const prefix = Math.abs(nums[0] - b) - ab;
        const suffix = Math.abs(nums.at(-1) - a) - ab;
        ans = Math.max(ans, prefix, suffix);
        min2 = Math.min(min2, Math.max(a, b));
        max2 = Math.max(max2, Math.min(a, b));
        show("PAIR " + i, "Add " + ab + " · prefix gain " + prefix + " · suffix gain " + suffix, build);
    }
    const gain = Math.max(ans, 2 * (max2 - min2));
    i = -1;
    return show("COMPLETE", sum + " + " + gain + " = " + (sum + gain), build, sum + gain);
}

export default {
    id: 1330, title, stageOnly: true,
    subtitle: "Compare endpoint gains with twice the gap between disjoint adjacent pairs.",
    fields: [
        { key: "nums", type: "array", label: "Values" }
    ],
    presets: [
        { name: "Interior gap", input: { nums: [2,3,1,5,4] } },
        { name: "Endpoint", input: { nums: [1,9,10] } },
        { name: "Single value", input: { nums: [7] } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(21) - 10) };
    },
    trace,
    code: `class Solution {
public:
    int maxValueAfterReverse(vector<int>& nums) {
        int n = size(nums);
        int sum = 0;
        int ans = 0;
        int min2 = 1e7;
        int max2 = -1e7;

        for (int i = 1; i < n; ++i)
        {
            int a = nums[i - 1];
            int b = nums[i];
            int ab = abs(a - b);

            sum += ab;
            ans = max(ans, abs(nums[0] - b) - ab);
            ans = max(ans, abs(nums.back() - a) - ab);
            min2 = min(min2, max(a, b));
            max2 = max(max2, min(a, b));
        }

        return sum + max(ans, (max2 - min2) * 2);
    }
};`.split("\n")
};
