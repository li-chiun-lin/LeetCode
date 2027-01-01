import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "810. Chalkboard XOR Game";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

function trace({ nums }) {
    if (!nums.length || !nums.every(v => Number.isInteger(v) && v >= 0 && v < 65536))
        throw Error("Use integers from 0 to 65535.");
    const show = playback(), even = nums.length % 2 === 0;
    const bits = nums.reduce((width, v) => Math.max(width, v.toString(2).length), 4);
    const binary = v => v.toString(2).padStart(bits, "0");
    let x = 0, before = 0, i = 0;
    function rows() {
        const start = Math.max(0, Math.min(i - 2, nums.length - 5));
        const board = nums.slice(start, start + 5);
        return [
            ["Board", board, board.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral")],
            ["Before", [binary(before)]],
            ["XOR with", [binary(nums[i])], ["brass"]],
            ["After", [binary(x)], ["teal"]],
            ["Tests", ["Zero · " + (x === 0), "Even · " + even], [x === 0 ? "emerald" : "neutral", even ? "emerald" : "neutral"]]
        ];
    }
    for (; i < nums.length; i++) {
        before = x;
        x ^= nums[i];
        show("XOR", before + " ⊕ " + nums[i] + " = " + x, rows);
    }
    i--;
    return show("COMPLETE", x === 0 ? "Zero XOR · Alice wins immediately." :
        even ? "Even board · Alice wins." : "Odd board with nonzero XOR · Bob wins.", rows, x === 0 || even);
}

export default {
    id: 810, title, stageOnly: true,
    subtitle: "Accumulate the board XOR, then test for zero or an even number of entries.",
    fields: [
        { key: "nums", type: "array", label: "Chalkboard values", placeholder: "1,1,2" }
    ],
    presets: [
        { name: "Odd length", input: {"nums":[1,1,2]} },
        { name: "Zero XOR", input: {"nums":[1,2,3]} },
        { name: "Even length", input: {"nums":[4,7,2,3]} },
        { name: "Single zero", input: {"nums":[0]} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 3 + roll(4) }, () => roll(16)) };
    },
    code: `class Solution {
public:
    bool xorGame(vector<int>& nums) {
        int x = 0;

        for (auto a : nums)
            x ^= a;

        return x == 0 || nums.size() % 2 == 0;
    }
};`.split("\n"),
    trace
};
