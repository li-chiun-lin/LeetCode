import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "738. Monotone Increasing Digits";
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
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 0 || n > 1e9) throw Error("Use an integer from 0 to 10⁹.");
    const show = playback(), digits = [...String(n)].map(Number);
    let ub = digits.length;
    const frame = (i = -1) => () => [
        ["Original", [n]],
        ["Digits", digits, digits.map((_, j) => i >= 0 && (j === i || j === i - 1) ? "brass" : j >= ub ? "crimson" : "teal")],
        ["Fill from", [ub < digits.length ? "index " + ub : "No suffix"], ["brass"]]
    ];
    for (let i = digits.length - 1; i > 0; --i) {
        const pair = digits[i - 1] + " and " + digits[i];
        if (digits[i - 1] > digits[i]) {
            ub = i;
            --digits[i - 1];
            show("DECREMENT", pair + " descend. Lower the left digit.", frame(i));
        } else show("COMPARE", pair + " are in order.", frame(i));
    }
    while (ub < digits.length) {
        digits[ub++] = 9;
        show("FILL", "Set digit " + (ub - 1) + " to 9.", frame());
    }
    const result = Number(digits.join(""));
    return show("COMPLETE", "Largest monotone number = " + result, frame(), result);
}

export default {
    id: 738, title, stageOnly: true,
    subtitle: "Scan right to left, then fill the affected suffix with nines.",
    fields: [
        {"key":"n","type":"number","label":"Number","placeholder":"332"}
    ],
    presets: [
        {"name":"Cascade","input":{"n":332}},
        {"name":"Leading zero","input":{"n":10}},
        {"name":"Already sorted","input":{"n":1234}},
        {"name":"Long suffix","input":{"n":12043}}
    ],
    randomInput() {
        return { n: roll(1000000) };
    },
    code: `class Solution {
public:
    int monotoneIncreasingDigits(int n) {
        string s = to_string(n);
        char ub = s.size();

        for (int i = s.size() - 1; i > 0; --i)
        {
            if (s[i - 1] > s[i])
            {
                ub = i;
                -- s[i - 1];
            }
        }

        while (ub < s.size())
            s[ub ++] = '9';

        return stoi(s);
    }
};`.split("\n"),
    trace
};
