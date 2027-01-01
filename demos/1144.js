import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1144. Decrease Elements To Make Array Zigzag";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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

export function trace({ nums }) {
    const show = playback(), cost = [0, 0], cuts = [];
    function frame(i, parity) {
        const start = Math.max(0, Math.min(i - 3, nums.length - 7));
        const values = nums.slice(start, start + 7);
        const colors = values.map((_, j) => start + j === i ? "brass" :
            (start + j) % 2 === parity ? "teal" : "neutral");
        return [
            ["Index", values.map((_, j) => start + j), colors],
            ["Before", values, colors],
            ["Valleys", values.map((v, j) => v - ((start + j) % 2 === parity ? cuts[start + j] ?? 0 : 0)), colors],
            ["Moves", ["Even " + cost[0], "Odd " + cost[1]], parity ? ["neutral","emerald"] : ["emerald"]]
        ];
    }
    for (let i = 0; i < nums.length; i++) {
        const l = nums[i - 1] ?? 1e6, r = nums[i + 1] ?? 1e6;
        cuts[i] = Math.max(0, nums[i] - Math.min(l, r) + 1);
        cost[i % 2] += cuts[i];
        show(i % 2 ? "ODD VALLEY" : "EVEN VALLEY", "Lower index " + i + " by " + cuts[i] + " to sit below its neighbors.",
            () => frame(i, i % 2));
    }
    const result = Math.min(...cost);
    return show("COMPLETE", "Minimum moves · " + result, () => frame(-1, cost.indexOf(result)), result);
}

export default {
    id: 1144, title, stageOnly: true,
    subtitle: "Count the moves to lower each value below its neighbors, then compare even and odd valleys.",
    fields: [
        {key: "nums", type: "array", label: "Values", placeholder: "1,2,3"}
    ],
    presets: [
        {name: "Ascending", input: {nums: [1,2,3]}},
        {name: "Mixed peaks", input: {nums: [9,6,1,6,2]}},
        {name: "Already zigzag", input: {nums: [4,1,5,2]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 + roll(3) }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    int movesToMakeZigzag(vector<int>& nums) {
        int n = size(nums);
        vector<int> ans(2);
        int l = 0, r = 0;

        for (int i = 0; i < n; ++i)
        {
            l = i > 0 ? nums[i - 1] : 1e6;
            r = i + 1 < n ? nums[i + 1] : 1e6;
            ans[i % 2] += max(0, nums[i] - min(l, r) + 1);
        }

        return min(ans[0], ans[1]);
    }
};`.split("\n"),
    trace
};
