import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1137. N-th Tribonacci Number";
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
                const pitch = space / 3;
                const top = 78 + rows.length * 54;
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                rows.forEach(([label, cells, tones = []], row) => {
                    const y = 102 + row * 54;
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, tones[i]));
                });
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

export function trace({ n }) {
    if (!Number.isInteger(n) || n < 0 || n > 37) throw Error("Choose an index from 0 to 37.");
    const show = playback(), target = n;
    let t0 = 0, t1 = 1, t2 = 1, index = 2;
    const build = () => [
        ["Index", [index - 2, index - 1, index]],
        ["Register", ["t0", "t1", "t2"], ["indigo", "teal", "brass"]],
        ["Value", [t0, t1, t2], ["indigo", "teal", "brass"]]
    ];
    if (n <= 2) return show("BASE CASE", "Read T(" + n + ") directly.", build, n === 2 ? 1 : n);
    show("SEEDS", "Start with the first three terms.", build);
    while (--n >= 2) {
        const t = t0;
        t0 = t1;
        t1 = t2;
        t2 = t + t0 + t1;
        index++;
        show("SHIFT", t + " + " + t0 + " + " + t1 + " = " + t2, build);
    }
    return show("COMPLETE", "T(" + target + ") = " + t2, build, t2);
}

export default {
    id: 1137, title, stageOnly: true,
    subtitle: "Save the oldest term, shift the three registers and add their previous values.",
    fields: [
        { key: "n", type: "number", label: "Index (0–37)", placeholder: "5" }
    ],
    presets: [
        { name: "First shifts", input: { n: 5 } },
        { name: "Zero", input: { n: 0 } },
        { name: "Third seed", input: { n: 2 } },
        { name: "Longer run", input: { n: 12 } }
    ],
    randomInput() {
        return { n: roll(38) };
    },
    code: `class Solution {
public:
    int tribonacci(int n) {
        if (n == 0 || n == 1)
            return n;
        if (n == 2)
            return 1;

        int t0 = 0;
        int t1 = 1;
        int t2 = 1;
        int t = 0;

        while (-- n >= 2)
        {
            t = t0;
            t0 = t1;
            t1 = t2;
            t2 = t + t0 + t1;
        }

        return t2;
    }
};`.split("\n"),
    trace
};
