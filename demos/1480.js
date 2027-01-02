import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1480. Running Sum of 1d Array";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ nums }) {
    if (!nums.length) throw Error("Enter at least one number.");
    const show = playback(), ret = Array(nums.length).fill("·");
    const rows = i => [
        ["Numbers", nums, nums.map((_, j) => j === i ? "brass" : "neutral")],
        ["Prefixes", ret, ret.map((_, j) => j === i ? "emerald" : j < i ? "teal" : "neutral")]
    ];
    ret[0] = nums[0];
    show("SEED", "Copy the first number into the first prefix.", rows(0));
    for (let i = 1; i < nums.length; i++) {
        ret[i] = ret[i - 1] + nums[i];
        show("INDEX " + i, ret[i - 1] + " + (" + nums[i] + ") = " + ret[i], rows(i));
    }
    return show("COMPLETE", "Each prefix includes its current number.", rows(nums.length), ret);
}

export default {
    id: 1480, title, stageOnly: true,
    subtitle: "Carry each prefix sum into the next position.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"1,2,3,4"}
    ],
    presets: [
        {"name":"Increasing","input":{"nums":[1,2,3,4]}},
        {"name":"Sign changes","input":{"nums":[3,-5,2,0,7]}},
        {"name":"Single value","input":{"nums":[-4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(17) - 8) };
    },
    code: `class Solution {
public:
    vector<int> runningSum(vector<int>& nums) {
        int n = nums.size();
        vector<int> ret(n);

        ret[0] = nums[0];

        for (int i = 1; i < n; ++i)
            ret[i] = ret[i - 1] + nums[i];

        return ret;
    }
};`.split("\n"),
    trace
};
