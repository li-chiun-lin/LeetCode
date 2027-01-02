import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1558. Minimum Numbers of Function Calls to Make Target Array";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Binary costs") {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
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
    if (nums.some(x => !Number.isInteger(x) || x < 0 || x > 2147483647))
        throw Error("Use nonnegative 32-bit integers.");
    const show = playback();
    let total = 0, width = 1, i = 0, x, bits, ones;
    const build = () => [
        ["Target", nums, nums.map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral")],
        ["Remaining", [x.toString(2)], "indigo"],
        ["Scanned", [bits + " bits", ones + " ones"]],
        ["Costs", [total + " adds", (width - 1) + " doubles"], "teal"]
    ];
    for (; i < nums.length; i++) {
        x = nums[i];
        bits = ones = 0;
        while (x) {
            const bit = x & 1;
            ones += bit;
            x >>= 1;
            bits++;
            show("SHIFT", "Read " + bit + " and shift right one place.", build);
        }
        width = Math.max(width, bits);
        total += ones;
        show("COUNT", "Add " + ones + " increments for " + nums[i] + ".", build);
    }
    return show("TOTAL", total + " + " + (width - 1) + " = " + (total + width - 1),
        () => [["Target", nums], ["Increments", [total]], ["Doublings", [width - 1]]], total + width - 1);
}

export default {
    id: 1558, title, stageOnly: true,
    subtitle: "Count one increment per set bit and share the doublings across all values.",
    fields: [
        {"key":"nums","type":"array","label":"Target values","placeholder":"1,5,8"}
    ],
    presets: [
        {"name":"Shared shifts","input":{"nums":[1,5,8]}},
        {"name":"All zero","input":{"nums":[0,0]}},
        {"name":"Dense bits","input":{"nums":[7,15,3]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 }, () => roll(32)) };
    },
    code: `class Solution {
public:
    int minOperations(vector<int>& nums) {
        int ret = 0;
        int ma = 1;
        // op 1: set the least significant bit.
        // op 2: shfit 1 position toward most significant bit, i.e., left shift (<<).
        for (int x : nums)
        {
            // count for set bit 1
            // find the MSB.
            int c = 0;
            int m = 0;
            while (x)
            {
                c += x & 1;
                x >>= 1;
                ++ m;
            }
            // with every set bit 1, we have to perform one op 1.
            // for the largest nums, which have the largest MSB, we have to perform op 2 that many times.
            ma = max(ma, m);
            ret += c;
        }
        return ret + ma - 1;
    }
};`.split("\n"),
    trace
};
