import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "977. Squares of a Sorted Array";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);

                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ nums }, merge) {
    if (nums.some((v, i) => v < nums[i - 1])) throw Error("Enter numbers in ascending order.");
    const show = playback(), neg = [], pos = [], output = [], values = [...nums];
    let i = 0, j = -1, cursor = 0;
    function build() {
        function row(label, a, active, tone) {
            const start = Math.max(0, Math.min(active - 2, a.length - 6));
            const cells = a.slice(start, start + 6);
            return [label, cells, cells.map((_, k) => start + k === active ? tone : "neutral")];
        }
        const rows = [row("Input", nums, cursor, "brass")];
        if (merge) rows.push(row("Negative", neg, j, "indigo"), row("Other ≥ 0", pos, i, "teal"));
        else if (!output.length) rows.push(row("Working", values, cursor, "teal"));
        if (merge || output.length) rows.push(row("Output", output, output.length - 1, "emerald"));
        return { rows };
    }
    for (; cursor < nums.length; cursor++) {
        const x = nums[cursor];
        if (merge) {
            (x < 0 ? neg : pos).push(x * x);
            j = neg.length - 1;
        } else values[cursor] *= values[cursor];
        show(merge ? "PARTITION" : "SQUARE", "(" + x + ")² = " + x * x, build);
    }
    if (merge) {
        while (i < pos.length || j >= 0) {
            const takePos = j < 0 || (i < pos.length && pos[i] < neg[j]);
            output.push(takePos ? pos[i++] : neg[j--]);
            show("MERGE", "Append " + output.at(-1) + (takePos ? " from the nonnegative side." : " from the negative side."), build);
        }
    } else {
        values.sort((a, b) => a - b);
        output.push(...values);
    }
    return show("COMPLETE", merge ? "Both runs are exhausted." : "Sort the squares in ascending order.", build, output);
}

export default {
    id: 977, title, stageOnly: true,
    subtitle: "Square a sorted sequence and restore ascending order.",
    fields: [
        {"key":"nums","type":"array","label":"Sorted numbers","placeholder":"-4,-1,0,3,10"}
    ],
    presets: [
        {"name":"Mixed signs","input":{"nums":[-4,-1,0,3,10]}},
        {"name":"All negative","input":{"nums":[-7,-3,-1]}},
        {"name":"Equal squares","input":{"nums":[-3,-2,2,3]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(21) - 10).sort((a, b) => a - b) };
    },
    approaches: [{
        name: "C++ · Split and merge",
        subtitle: "Read negative squares backwards and nonnegative squares forwards.",
        code: `class Solution {
public:
    vector<int> sortedSquares(vector<int>& nums) {
        vector<int> pos;
        vector<int> neg;
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int n : nums)
        {
            if (n < 0)
                neg.push_back(n * n);
            else
                pos.push_back(n * n);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int i = 0;\x20
        int j = neg.size() - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < pos.size() && j >= 0)
        {
            if (pos[i] < neg[j])
                ret.push_back(pos[i ++]);
            else
                ret.push_back(neg[j --]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < pos.size())
            ret.push_back(pos[i ++]);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j >= 0)
            ret.push_back(neg[j --]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }, {
        name: "C++ · Square and sort",
        subtitle: "Square each entry in place on a copy, then sort.",
        code: `class Solution {
public:
    vector<int> sortedSquares(vector<int>& nums) {
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int& x : nums)
            x *= x;
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(nums), end(nums));
\x20\x20\x20\x20\x20\x20\x20\x20
        return nums;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }]
};
