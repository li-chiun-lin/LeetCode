import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1250. Check If It Is a Good Array";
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
                const size = Math.max(45, ...rows[0][1].map(v => String(v).length * 10 + 22));
                const bands = rows.map(([label, cells, tones = []]) => {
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
                    const pitch = space / columns;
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

function trace({ nums }) {
    if (!nums.length || !nums.every(x => Number.isInteger(x) && x > 0)) throw Error("Enter positive integers.");
    const show = playback(), history = [];
    let g = nums[0], i = 0;
    const build = () => {
        const start = Math.max(0, Math.min(i, nums.length - 1) - 5);
        const values = nums.slice(start, start + 8);
        return [
            ["Numbers", values, values.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral")],
            ["GCD", history.slice(start), history.slice(start).map(x => x === 1 ? "emerald" : "indigo")],
            ["Good", [g === 1], [g === 1 ? "emerald" : "crimson"]]
        ];
    };
    for (const x of nums) {
        const previous = g;
        let b = x;
        while (b) [g, b] = [b, g % b];
        history.push(g);
        show("FOLD", "gcd(" + previous + ", " + x + ") = " + g, build);
        if (g === 1) return show("COMPLETE", "GCD reached one. Stop early.", build, true);
        i++;
    }
    return show("COMPLETE", "Every number shares the factor " + g + ".", build, false);
}

export default {
    id: 1250, title, stageOnly: true,
    subtitle: "Fold the greatest common divisor until it reaches one.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"12,5,7,23"}
    ],
    presets: [
        {"name":"Collective gcd","input":{"nums":[12,5,7,23]}},
        {"name":"Common factor","input":{"nums":[6,10,14]}},
        {"name":"Three needed","input":{"nums":[6,10,15]}}
    ],
    randomInput() {
        const factor = 1 + roll(3);
        return { nums: Array.from({ length: 6 }, () => factor * (1 + roll(25))) };
    },
    code: `class Solution {
public:
    bool isGoodArray(vector<int>& nums) {
        int g = nums[0];

        for (int x : nums)
            if ((g = gcd(g, x)) == 1)
                return true;

        return false;
    }
};`.split("\n"),
    trace
};
