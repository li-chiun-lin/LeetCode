import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "976. Largest Perimeter Triangle";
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

function trace({ nums }) {
    const sides = [...nums].sort((a, b) => a - b), show = playback();
    let i = sides.length - 3;
    function build() {
        const start = Math.max(0, Math.min(i - 2, sides.length - 7));
        const values = sides.slice(start, start + 7);
        const [a, b, c] = sides.slice(i, i + 3);
        return { rows: [
            ["Sorted", values, values.map((_, j) => start + j === i + 2 ? "brass" :
                start + j >= i && start + j < i + 2 ? "teal" : "neutral")],
            ["Short pair", [a + " + " + b + " = " + (a + b)], ["teal"]],
            ["Longest", [c], ["brass"]],
            ["Test", [a + b + (a + b > c ? " > " : " ≤ ") + c], [a + b > c ? "emerald" : "crimson"]]
        ] };
    }
    if (i < 0 || sides.some(v => v <= 0)) throw Error("Enter at least three positive lengths.");
    show("SORT", "Start with the three longest sides.", build);
    for (; i >= 0; i--) {
        const sum = sides[i] + sides[i + 1], longest = sides[i + 2];
        if (sum > longest) return show("COMPLETE", "Largest perimeter · " + (sum + longest), build, sum + longest);
        show("REJECT", "The two shorter sides cannot close the triangle.", build);
    }
    i = 0;
    return show("COMPLETE", "No triangle has positive area · return 0.", build, 0);
}

export default {
    id: 976, title, stageOnly: true,
    subtitle: "Scan sorted triples from the longest sides down.",
    fields: [
        {"key":"nums","type":"array","label":"Side lengths","placeholder":"3,6,2,3"}
    ],
    presets: [
        {"name":"Skip longest","input":{"nums":[3,6,2,3]}},
        {"name":"Degenerate","input":{"nums":[1,2,3]}},
        {"name":"Largest first","input":{"nums":[4,2,3,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => 1 + roll(20)) };
    },
    code: `class Solution {
public:
\x20\x20\x20\x20
    int largestPerimeter(vector<int>& nums) {
        int n = nums.size();
        sort(nums.begin(), nums.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 3; i >= 0; --i)
            if (nums[i] + nums[i + 1] > nums[i + 2])
                return nums[i] + nums[i + 1] + nums[i + 2];
\x20\x20\x20\x20\x20\x20\x20\x20
        return 0;
    }
};`.split("\n"),
    trace
};
