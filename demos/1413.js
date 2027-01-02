import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1413. Minimum Value to Get Positive Step by Step Sum";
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
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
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

function trace({ nums }) {
    const show = playback(), prefixes = [];
    let sum = 0, low = Infinity;
    const start = () => low > 0 ? 1 : 1 - low;
    const build = () => [
        ["Values", nums, nums.map((_, k) => k === prefixes.length - 1 ? "brass" : "neutral")],
        ["Prefix", prefixes, prefixes.map(x => x === low ? "crimson" : "neutral")],
        ["Min < 0", [low === Infinity ? "none" : low], ["crimson"]],
        ["Start", [start()], ["teal"]],
        ["Lifted", prefixes.map(x => x + start()), prefixes.map(x => x + start() === 1 ? "emerald" : "neutral")]
    ];
    show("START", "The starting value must be at least one.", build);
    for (const x of nums) {
        sum += x;
        prefixes.push(sum);
        const dip = sum < 0 && sum < low;
        if (sum < 0) low = Math.min(low, sum);
        show(dip ? "NEW LOW" : "ADD", "Prefix = " + sum + ". Required start = " + start(), build);
    }
    return show("COMPLETE", low > 0 ? "All prefixes are nonnegative. Return 1." : "1 − (" + low + ") = " + start(), build, start());
}

export default {
    id: 1413, title, stageOnly: true,
    subtitle: "Track the lowest negative prefix and lift it to one.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"-3,2,-3,4,2"}
    ],
    presets: [
        {"name":"New lows","input":{"nums":[-3,2,-3,4,2]}},
        {"name":"No deficit","input":{"nums":[1,2]}},
        {"name":"Touches zero","input":{"nums":[2,-2,3]}},
        {"name":"Late dip","input":{"nums":[1,-2,-3]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(11) - 6) };
    },
    code: `class Solution {
public:
    int minStartValue(vector<int>& nums) {
        int m = INT_MAX;
        int sum = 0;

        for (int n : nums)
        {
            sum += n;
            if (sum < 0)
                m = min(m, sum);
        }

        if (m > 0)
            return 1;

        return 1 - m;
    }
};`.split("\n"),
    trace
};
