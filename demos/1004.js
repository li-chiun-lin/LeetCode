import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1004. Max Consecutive Ones III";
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
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function windowTrace({ nums, k }, mode) {
    if (!nums.every(v => v === 0 || v === 1) || !Number.isInteger(k) || k < 0)
        throw Error("Use binary digits and a nonnegative flip budget.");
    const show = playback();
    let j = 0, best = 0, end = 0;
    function build() {
        const start = Math.max(0, end - 12), bits = nums.slice(start, start + 12);
        return [
            ["From " + start, bits, bits.map((v, i) => i + start < j || i + start >= end ? "neutral" :
                k < 0 ? "crimson" : v ? "teal" : "brass")],
            ["Window", ["[" + j + ", " + end + ")"], ["indigo"]],
            ["Budget", [k, "Width " + Math.max(0, end - j)], [k < 0 ? "crimson" : "brass", "teal"]],
            mode === 3 ? ["Answer", [end - j], ["emerald"]] : ["Best", [best], ["emerald"]]
        ];
    }
    for (let i = 0; i < nums.length; i++) {
        if (mode === 1 && !nums[i] && !k) {
            best = Math.max(best, i - j);
            while (nums[j++]) { /* pass the first zero */ }
            k++;
            end = Math.max(j, i);
            show("RETRY", "Pass the first zero and retry index " + i + ".", build);
            i--;
            continue;
        }
        end = i + 1;
        if (!nums[i]) k--;
        if (mode === 2) {
            while (k < 0) {
                if (!nums[j++]) k++;
                show("SHRINK", "Drop index " + (j - 1) + " to restore the budget.", build);
            }
            best = Math.max(best, end - j);
        } else if (mode === 3 && k < 0) {
            if (!nums[j++]) k++;
            show("SHIFT", "Keep the same width even if still over budget.", build);
            continue;
        }
        if (j > i) show("SKIP", "The zero at index " + i + " is already outside the window.", build);
        else show("EXTEND", "Include index " + i + (nums[i] ? " without spending a flip." : " using one flip."), build);
    }
    if (mode === 1) best = Math.max(best, nums.length - j);
    const result = mode === 3 ? nums.length - j : best;
    return show("COMPLETE", "Longest achievable run · " + result, build, result);
}

export default {
    id: 1004, title, stageOnly: true,
    subtitle: "Track the left edge and remaining flips as each bit enters the window.",
    fields: [
        { key: "nums", type: "array", label: "Bits", placeholder: "1,1,0,0,1,0,1,1,1" },
        { key: "k", type: "number", label: "Flip budget", placeholder: "2" }
    ],
    presets: [
        { name: "Two flips", input: { nums: [1,1,0,0,1,0,1,1,1], k: 2 } },
        { name: "No flips", input: { nums: [0,1,1,0,1], k: 0 } },
        { name: "All zeros", input: { nums: [0,0,0,0], k: 2 } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 10 }, () => roll(2)), k: roll(4) };
    },
    approaches: [{
        name: "C++ · Retry the zero",
        subtitle: "Save the length before shifting past the oldest zero.",
        code: `class Solution {
public:
    int longestOnes(vector<int>& nums, int k) {
        int j = 0;
        int ret = 0;

        for (int i = 0; i < nums.size(); ++i)
        {
            if (nums[i] == 0)
            {
                if (k)
                {
                    -- k;
                }
                else
                {
                    ret = max(ret, i - j);

                    while (nums[j ++]);

                    ++ k;
                    -- i;
                }
            }
        }

        ret = max(ret, (int)nums.size() - j);

        return ret;
    }
};`.split("\n"),
        trace: input => windowTrace(input, 1)
    }, {
        name: "C++ · Restore the budget",
        subtitle: "Shrink until the window is valid, then update the best length.",
        code: `class Solution {
public:
    int longestOnes(vector<int>& nums, int k) {
        int j = 0;
        int ret = 0;

        for (int i = 0; i < nums.size(); ++i)
        {
            if (nums[i] == 0)
                -- k;

            while (k < 0)
                if (nums[j ++] == 0)
                    ++ k;

            ret = max(ret, i - j + 1);
        }

        return ret;
    }
};`.split("\n"),
        trace: input => windowTrace(input, 2)
    }, {
        name: "C++ · Shift once",
        subtitle: "Only grow when feasible. The final width records the maximum.",
        code: `class Solution {
public:
    int longestOnes(vector<int>& nums, int k) {
        int j = 0;
        int ret = 0;

        for (int i = 0; i < nums.size(); ++i)
        {
            if (nums[i] == 0)
                -- k;

            if (k < 0 && nums[j ++] == 0)
                ++ k;
        }

        return nums.size() - j;
    }
};`.split("\n"),
        trace: input => windowTrace(input, 3)
    }]
};
