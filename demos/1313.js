import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1313. Decompress Run-Length Encoded List";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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
    const a = [...nums], show = playback(), result = [];
    if (a.length % 2 || !a.every(x => Number.isInteger(x) && x >= 1 && x <= 100))
        throw Error("Enter pairs of integers from 1 to 100.");
    for (let i = 0; i < a.length; i += 2) {
        const build = () => [
            ["Run", [i / 2 + 1, nums[i] + " × " + a[i + 1]], ["indigo", "brass"]],
            ["Counter", [a[i]], [a[i] < 0 ? "crimson" : "teal"]],
            [result.length > 12 ? "Last 12" : "Output", result.slice(-12), result.slice(-12).map((_, k, row) => k === row.length - 1 ? "emerald" : "neutral")]
        ];
        while (--a[i] >= 0) {
            result.push(a[i + 1]);
            show("APPEND", "Append " + a[i + 1] + " · " + a[i] + " copies left.", build);
        }
        show("NEXT RUN", "The counter reached −1. Advance by two.", build);
    }
    return show("COMPLETE", result.length + " values unpacked.", () => [
        ["Input", nums.slice(0, 12)], [result.length > 12 ? "Last 12" : "Output", result.slice(-12)]
    ], result);
}

export default {
    id: 1313, title, stageOnly: true,
    subtitle: "Decrement each frequency before testing it. Append one copy for every nonnegative count.",
    fields: [
        {"key":"nums","type":"array","label":"Frequency and value pairs","placeholder":"1,2,3,4"}
    ],
    presets: [
        {"name":"Two runs","input":{"nums":[1,2,3,4]}},
        {"name":"Repeated value","input":{"nums":[2,7,1,7,2,3]}},
        {"name":"Single run","input":{"nums":[4,9]}}
    ],
    randomInput() {
        return { nums: Array.from({length: 4}, () => [1 + roll(3), 1 + roll(9)]).flat() };
    },
    code: `class Solution {
public:
    vector<int> decompressRLElist(vector<int>& nums) {
        vector<int> ret;

        for (int i = 0; i < nums.size(); i += 2)
            while (-- nums[i] >= 0)
                ret.push_back(nums[i + 1]);

        return ret;
    }
};`.split("\n"),
    trace
};
