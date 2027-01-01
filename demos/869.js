import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "869. Reordered Power of 2";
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

function counts(n) {
    const d = Array(10).fill(0);
    while (n) {
        d[n % 10]++;
        n = Math.floor(n / 10);
    }
    return d;
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw Error("Enter an integer from 1 to 10⁹.");
    const show = playback(), input = counts(n);
    for (let i = 0; i < 30; i++) {
        const power = 1 << i, candidate = counts(power);
        const colors = input.map((v, j) => v !== candidate[j] ? "crimson" : v ? "emerald" : "neutral");
        const build = () => ({
            caption: "n = " + n, rows: [
                ["Power", ["2^" + i, power], ["indigo", "brass"]],
                ...[0, 5].flatMap(start => [
                    ["Digit", Array.from({ length: 5 }, (_, j) => start + j), Array(5).fill("indigo")],
                    ["Input", input.slice(start, start+5), colors.slice(start, start+5)],
                    ["Power", candidate.slice(start, start+5), colors.slice(start, start+5)]
                ])
            ]
        });
        if (input.every((v, j) => v === candidate[j]))
            return show("MATCH", "All counts agree. The digits can form " + power, build, true);
        if (i === 29) return show("COMPLETE", "No power matched all ten counts.", build, false);
        show("COMPARE", "Red marks different digit counts for " + power, build);
    }
}

export default {
    id: 869, title, stageOnly: true,
    subtitle: "Compare the ten digit counts with each power from 2⁰ through 2²⁹.",
    fields: [
        { key: "n", type: "number", label: "Positive integer", placeholder: "821" }
    ],
    presets: [
        { name: "Rearrange", input: { n: 821 } },
        { name: "Zero included", input: { n: 2401 } },
        { name: "No match", input: { n: 10 } },
        { name: "Already a power", input: { n: 16 } }
    ],
    randomInput() {
        return { n: roll(2) ? 1 << roll(20) : 1 + roll(999) };
    },
    code: `class Solution {
    vector<int> digit(int n)
    {
        vector<int> d(10);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (n)
        {
            ++ d[n % 10];
            n /= 10;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return d;
    }
\x20\x20\x20\x20
public:
    bool reorderedPowerOf2(int n) {
        auto nd = digit(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < 30; ++i)
            if (nd == digit(1 << i))
                return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace
};
