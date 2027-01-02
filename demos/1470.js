import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1470. Shuffle the Array";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ nums, n }) {
    const show = playback();
    if (nums.length !== 2 * n) throw Error("Supply exactly 2n values.");
    const result = [], x = nums.slice(0, n), y = nums.slice(n);
    let active = -1;
    const build = () => [
        ["X", x, x.map((_, i) => i === active ? "teal" : "neutral")],
        ["Y", y, y.map((_, i) => i === active ? "brass" : "neutral")],
        ["Output", result, result.map((_, i) => i % 2 ? "brass" : "teal")]
    ];
    for (let i = 0, j = n; j < nums.length; i++, j++) {
        active = i;
        result.push(nums[i]);
        show("FIRST HALF", "Append nums[" + i + "] = " + nums[i], build);
        result.push(nums[j]);
        show("SECOND HALF", "Append nums[" + j + "] = " + nums[j], build);
    }
    active = -1;
    return show("COMPLETE", n + " pairs interleaved.", build, result);
}

export default {
    id: 1470, title, stageOnly: true,
    subtitle: "Move two pointers in lockstep, appending one value from each half.",
    fields: [
        {"key":"nums","type":"array","label":"Two equal halves","placeholder":"2,5,1,3,4,7"},
        {"key":"n","type":"number","label":"Half length","placeholder":"3"}
    ],
    presets: [
        {"name":"Three pairs","input":{"nums":[2,5,1,3,4,7],"n":3}},
        {"name":"Repeats","input":{"nums":[1,1,2,2],"n":2}},
        {"name":"Single pair","input":{"nums":[4,9],"n":1}}
    ],
    randomInput() {
        const n = 2 + roll(4);
        return { nums: Array.from({ length: 2 * n }, () => 1 + roll(9)), n };
    },
    code: `class Solution {
public:
    vector<int> shuffle(vector<int>& nums, int n) {
        vector<int> ret;
        for (int i = 0, j = n; j < nums.size(); ++i, ++j)
        {
            ret.push_back(nums[i]);
            ret.push_back(nums[j]);
        }
        return ret;
    }
};`.split("\n"),
    trace
};
