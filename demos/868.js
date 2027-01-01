import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "868. Binary Gap";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 158;
                let y = 72;
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
                });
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw Error("Enter an integer from 1 to 10⁹.");
    const show = playback(), bits = [...n.toString(2)], original = n;
    let best = 0, pre = n, i = 0, left = -1, right = -1;
    const positions = bits.map((_, j) => bits.length - j - 1);
    const build = () => ({
        caption: "n = " + original, rows: [
            ["Position", positions, positions.map(j => j === i ? "brass" : "neutral")],
            ["Bits", bits, positions.map(j => j === i ? "brass" : j === left || j === right ? "emerald" : j < i ? "teal" : "neutral")],
            ["Last one", [pre === original ? "—" : pre], ["teal"]],
            ["Best gap", [best], ["emerald"]]
        ]
    });
    while (n) {
        let note = "Zero leaves the previous position unchanged.";
        if (n & 1) {
            if (i - pre > best) {
                left = pre;
                right = i;
            }
            best = Math.max(best, i - pre);
            note = pre === original ? "Record the first set bit." : i + " − " + pre + " = " + (i - pre);
            pre = i;
        }
        show(n & 1 ? "SET BIT" : "SHIFT", note, build);
        i++;
        n >>= 1;
    }
    return show("COMPLETE", "Longest distance · " + best, build, best);
}

export default {
    id: 868, title, stageOnly: true,
    subtitle: "Read bits from right to left and compare each set bit with the previous one.",
    fields: [
        { key: "n", type: "number", label: "Positive integer", placeholder: "22" }
    ],
    presets: [
        { name: "Two gaps", input: { n: 22 } },
        { name: "Single one", input: { n: 8 } },
        { name: "Wide gap", input: { n: 65 } }
    ],
    randomInput() {
        return { n: 1 + roll(255) };
    },
    code: `class Solution {
public:
    int binaryGap(int n) {
        int m = 0;
        int pre = n;
        int i = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (n)
        {
            if (n & 1)
            {
                m = max(m, i - pre);
                pre = i;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ++ i;
            n >>= 1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return m;
    }
};`.split("\n"),
    trace
};
