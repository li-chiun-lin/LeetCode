import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "775. Global and Local Inversions";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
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
    const show = playback();
    let i = 0;
    function rows() {
        const start = Math.max(0, Math.min(i - 2, nums.length - 5));
        const values = nums.slice(start, start + 5);
        const indices = values.map((_, k) => start + k);
        const gaps = values.map((v, k) => Math.abs(v - indices[k]));
        const colors = indices.map((j, k) => j > i ? "neutral" : gaps[k] > 1 ? "crimson" : j === i ? "brass" : "teal");
        return [
            ["Index", indices, colors],
            ["Value", values, colors],
            ["Distance", gaps.map((gap, k) => indices[k] <= i ? gap : "·"), colors]
        ];
    }
    for (; i < nums.length; i++) {
        const gap = Math.abs(nums[i] - i);
        show("DISTANCE", "|" + nums[i] + " − " + i + "| = " + gap, rows);
        if (gap > 1) return show("REJECT", "Distance exceeds one · false", rows, false);
    }
    return show("COMPLETE", "All inversions are local · true", rows, true);
}

export default {
    id: 775, title, stageOnly: true,
    subtitle: "Check that each value is at most one position away from its index.",
    fields: [
        { key: "nums", type: "array", label: "Permutation from 0", placeholder: "1,0,2" }
    ],
    presets: [
        { name: "Local swap", input: {"nums":[1,0,2]} },
        { name: "Long jump", input: {"nums":[1,2,0]} },
        { name: "Sorted", input: {"nums":[0,1,2,3]} }
    ],
    randomInput() {
        const arr = Array.from({ length: 7 }, (_, i) => i);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return { nums: arr };
    },
    code: `class Solution {
public:
    bool isIdealPermutation(vector<int>& nums) {
        for (int i = 0; i < nums.size(); ++i)
            if (abs(nums[i] - i) > 1)
                return false;

        return true;
    }
};`.split("\n"),
    trace
};
