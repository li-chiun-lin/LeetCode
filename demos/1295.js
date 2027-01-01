import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1295. Find Numbers with Even Number of Digits";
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

function trace({ nums }, pairs) {
    const show = playback(), work = nums.slice(), colors = [];
    let count = 0, i = 0, digits = 0;
    function build() {
        const start = Math.max(0, Math.min(i - 7, nums.length - 10));
        return [
            ["From " + start, nums.slice(start, start + 10), colors.slice(start)],
            [pairs ? "Reduced" : "Quotient", work.slice(start, start + 10), colors.slice(start)],
            [pairs ? "Pairs cut" : "Digits", [digits], ["brass"]],
            ["Even", [count], ["emerald"]]
        ];
    }
    for (; i < nums.length; i++) {
        digits = 0;
        colors[i] = "brass";
        const divisor = pairs ? 100 : 10;
        while (pairs ? work[i] >= 100 : work[i] > 0) {
            const x = work[i];
            work[i] = Math.floor(x / divisor);
            digits++;
            show("DIVIDE", x + " ÷ " + divisor + " gives quotient " + work[i], build);
        }
        const even = pairs ? work[i] >= 10 : digits % 2 === 0;
        if (even) count++;
        colors[i] = even ? "emerald" : "neutral";
        show("CHECK", nums[i] + (even ? " has even length. Count it." : " has odd length. Skip it."), build);
    }
    return show("COMPLETE", count + " numbers have even digit counts.", build, count);
}

export default {
    id: 1295, title, stageOnly: true,
    subtitle: "Count digits one at a time or strip pairs and check the remaining digits.",
    fields: [
        {key: "nums",type: "array",label: "Positive integers",placeholder: "12,345,2,6,7896"}
    ],
    presets: [
        {name: "Mixed lengths",input: {nums: [12,345,2,6,7896]}},
        {name: "Six digits",input: {nums: [9,100000,1000]}},
        {name: "Odd lengths",input: {nums: [5,101,99999]}}
    ],
    randomInput() {
        return { nums: Array.from({length: 6}, () => 1 + roll(10 ** (1 + roll(5)))) };
    },
    approaches: [
        { name: "C++ · Count digits", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
    // Helper function to count the number of digits in an integer
    int countDigits(int x) {
        int digitCount = 0;

        while (x > 0) {
            ++digitCount;
            x /= 10;
        }

        return digitCount;
    }

public:
    // Returns the count of numbers in the array that have an even number of digits
    int findNumbers(vector<int>& nums) {
        int evenDigitCount = 0;

        for (int num : nums) {
            // If the number of digits is even, increment the count
            if (countDigits(num) % 2 == 0) {
                ++evenDigitCount;
            }
        }

        return evenDigitCount;
    }
};`.split("\n") },
        { name: "C · Remove pairs", stageOnly: true, trace: input => trace(input, true), code: `int findNumbers(int* nums, int numsSize){
    int cnt = 0;

    for (int i = 0; i < numsSize; ++i)
    {
        while (nums[i] >= 100)
            nums[i] /= 100;

        if (nums[i] >= 10)
            ++ cnt;
    }

    return cnt;
}`.split("\n") }
    ]
};
