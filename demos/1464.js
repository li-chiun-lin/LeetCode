import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1464. Maximum Product of Two Elements in an Array";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
    if (nums.length < 2) throw Error("Enter at least two numbers.");
    const show = playback("Largest two"), values = [...nums], factors = [];
    let sorted = false;
    const build = () => [
        [sorted ? "Sorted" : "Input", values.slice(-12), values.slice(-12).map((_, i, a) =>
            sorted && i >= a.length - 2 ? "brass" : "neutral")],
        ["Minus 1", factors, "teal"],
        ["Product", factors.length ? [factors[0] * factors[1]] : [], "emerald"]
    ];
    show("INPUT", "Choose two different positions.", build);
    values.sort((a, b) => a - b);
    sorted = true;
    show("SORT", "Take the last two positions, including ties.", build);
    factors.push(values.at(-1) - 1, values.at(-2) - 1);
    const product = factors[0] * factors[1];
    return show("MULTIPLY", factors.join(" × ") + " = " + product, build, product);
}

export default {
    id: 1464, title, stageOnly: true,
    subtitle: "Sort ascending and multiply the two largest values after subtracting one from each.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"3,4,5,2"}
    ],
    presets: [
        {"name":"Mixed","input":{"nums":[3,4,5,2]}},
        {"name":"Tied maxima","input":{"nums":[1,5,4,5]}},
        {"name":"Zero factor","input":{"nums":[4,1]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int n = nums.size();
        sort(nums.begin(), nums.end());

        return (nums[n - 1] - 1) * (nums[n - 2] - 1);
    }
};`.split("\n"),
    trace
};
