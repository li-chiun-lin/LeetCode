import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1447. Simplified Fractions";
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

function trace({ n }) {
    const show = playback();

    if (!Number.isInteger(n) || n < 1) throw Error("Choose a positive integer.");
    const result = [];
    const output = () => [result.length > 12 ? "Last 12" : "Kept", result.slice(-12)];
    for (let d = 2; d <= n; d++) {
        const fractions = [], factors = [], tones = [];
        for (let a = 1; a < d; a++) {
            let x = d, y = a;
            while (y) [x, y] = [y, x % y];
            const fraction = a + "/" + d;
            fractions.push(fraction);
            factors.push(x);
            tones.push(x === 1 ? "emerald" : "brass");
            if (x === 1) result.push(fraction);
            show(x === 1 ? "KEEP" : "SKIP", x === 1 ? fraction + " is in lowest terms." :
                "Both numbers are divisible by " + x + ".", () => [
                ["Trial", fractions, tones], ["GCD", factors, tones], output()
            ]);
        }
    }
    return show("COMPLETE", result.length + " simplified fractions.", () => [
        ["Limit", [n]], ["Count", [result.length], ["emerald"]], output()
    ], result);
}

export default {
    id: 1447, title, stageOnly: true,
    subtitle: "Scan denominators in order. Keep a fraction only when its numerator and denominator are coprime.",
    fields: [
        {"key":"n","type":"number","label":"Maximum denominator","placeholder":"4"}
    ],
    presets: [
        {"name":"Small fractions","input":{"n":4}},
        {"name":"Common factors","input":{"n":6}},
        {"name":"Empty range","input":{"n":1}}
    ],
    randomInput() {
        return { n: 3 + roll(5) };
    },
    code: `class Solution {
public:
    vector<string> simplifiedFractions(int n) {
        vector<string> ret;

        for (int d = 2; d <= n; ++d)
            for (int n = 1; n < d; ++n)
                if (gcd(d, n) == 1)
                    ret.push_back(to_string(n) + "/" + to_string(d));

        return ret;
    }
};`.split("\n"),
    trace
};
