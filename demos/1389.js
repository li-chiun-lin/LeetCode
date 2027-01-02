import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1389. Create Target Array in the Given Order";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ nums, index }) {
    if (nums.length !== index.length || index.some((p, i) => !Number.isInteger(p) || p < 0 || p > i))
        throw Error("Supply one index from 0 through i for each value.");
    const show = playback(), target = [];
    function build(i, p) {
        const focus = nums.map((_, j) => j === i ? "brass" : "neutral");
        return [
            ["Numbers", nums, focus],
            ["Indices", index, focus],
            ["Target", target, target.map((_, j) => j === p ? "emerald" : j > p ? "teal" : "neutral")]
        ];
    }
    show("START", "Begin with an empty target.", () => build(-1, Infinity));
    nums.forEach((v, i) => {
        const p = index[i], shift = target.length - p;
        target.splice(p, 0, v);
        show("INSERT", "Place " + v + " at " + p + ". Shift " + shift + " right.", () => build(i, p));
    });
    return show("COMPLETE", "All values are in position.", () => build(-1, Infinity), target);
}

export default {
    id: 1389, title, stageOnly: true,
    subtitle: "Insert each value at its given position and shift the remaining values right.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"0,1,2,3,4"},
        {"key":"index","type":"array","label":"Insertion indices","placeholder":"0,1,2,2,1"}
    ],
    presets: [
        {"name":"Middle inserts","input":{"nums":[0,1,2,3,4],"index":[0,1,2,2,1]}},
        {"name":"Reverse","input":{"nums":[5,7,9],"index":[0,0,0]}},
        {"name":"Append","input":{"nums":[2,2,3],"index":[0,1,2]}}
    ],
    randomInput() {
        const nums = Array.from({ length: 6 }, () => roll(20));
        return { nums, index: nums.map((_, i) => roll(i + 1)) };
    },
    code: `class Solution {
public:
    vector<int> createTargetArray(vector<int>& nums, vector<int>& index) {
        vector<int> target;

        for (int i = 0; i < nums.size(); ++i)
            target.insert(target.begin() + index[i], nums[i]);

        return target;
    }
};`.split("\n"),
    trace
};
