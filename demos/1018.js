import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1018. Binary Prefix Divisible By 5";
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
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ nums }) {
    const show = playback(), answer = [], mods = [];
    let acc = 0;
    function rows(i) {
        const start = Math.max(0, i - 8);
        const bits = nums.slice(start, start + 9);
        const colors = bits.map((_, k) => start + k === i ? "brass" : "neutral");
        const marks = bits.map((_, k) => answer[start + k] ? "emerald" : "neutral");
        return [
            ["Index", bits.map((_, k) => start + k), colors],
            ["Bits", bits, colors],
            ["Mod 5", bits.map((_, k) => mods[start + k] ?? "·"), marks],
            ["Divisible", bits.map((_, k) => start + k > i ? "·" : answer[start + k] ? "T" : "F"), marks]
        ];
    }
    for (let i = 0; i < nums.length; i++) {
        const old = acc;
        acc = ((acc << 1) | nums[i]) % 5;
        mods.push(acc);
        answer.push(acc === 0);
        show("SHIFT IN", "(" + old + " × 2 + " + nums[i] + ") % 5 = " + acc + " · " + answer[i], () => rows(i));
    }
    return show("COMPLETE", answer.filter(Boolean).length + " of " + nums.length + " prefixes are divisible by 5.",
        () => rows(nums.length - 1), answer);
}

export default {
    id: 1018, title, stageOnly: true,
    subtitle: "Shift in one bit at a time. A zero remainder marks a divisible prefix.",
    fields: [
        {"key":"nums","type":"array","label":"Binary digits","placeholder":"0,1,1"}
    ],
    presets: [
        {"name":"Leading zero","input":{"nums":[0,1,1]}},
        {"name":"Five and ten","input":{"nums":[1,0,1,0,1]}},
        {"name":"All zeros","input":{"nums":[0,0,0,0]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 4 + roll(6) }, () => roll(2)) };
    },
    code: `class Solution {
public:
    vector<bool> prefixesDivBy5(vector<int>& nums) {
        int n = nums.size();
        vector<bool> answer(n);
        int acc = 0;

        for (int i = 0; i < n; ++i)
        {
            acc <<= 1;
            acc |= nums[i];
            acc %= 5;
            answer[i] = acc == 0;
        }

        return answer;
    }
};`.split("\n"),
    trace
};
