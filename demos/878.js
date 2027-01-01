import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "878. Nth Magical Number";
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
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace(input) {
    if (![input.n, input.a, input.b].every(v => Number.isInteger(v) && v > 0))
        throw Error("Use positive integers.");
    const show = playback(), n = BigInt(input.n), a = BigInt(input.a), b = BigInt(input.b);
    let x = a, y = b;
    while (y) [x, y] = [y, x % y];
    const lcm = a * b / x;
    let l = a < b ? a : b, r = n * l;
    while (l < r) {
        const m = l + (r - l) / 2n;
        const count = m / a + m / b - m / lcm;
        show(count < n ? "RAISE LOW" : "LOWER HIGH", "Subtract shared multiples of " + lcm + ".", () => [
            ["Bounds", [l, r]], ["Midpoint", [m], ["brass"]],
            ["Counts", [m / a, m / b, "−" + (m / lcm)], ["indigo", "indigo", "crimson"]],
            ["Net / n", [count, n], ["teal", "neutral"]]
        ]);
        if (count < n) l = m + 1n;
        else r = m;
    }
    const result = Number(r % 1000000007n);
    return show("COMPLETE", "Reduce the first qualifying value modulo 10⁹ + 7.", () => [
        ["LCM", [lcm]], ["Value", [r], ["brass"]], ["Return", [result], ["emerald"]]
    ], result);
}

export default {
    id: 878, title, stageOnly: true,
    subtitle: "Count multiples of either divisor, subtracting the overlap once.",
    fields: [
        {key: "n", type: "number", label: "Rank", placeholder: "4"},
        {key: "a", type: "number", label: "Divisor a", placeholder: "2"},
        {key: "b", type: "number", label: "Divisor b", placeholder: "3"}
    ],
    presets: [
        {name: "Shared multiples", input: {n: 4, a: 2, b: 3}},
        {name: "Nested divisors", input: {n: 5, a: 2, b: 4}},
        {name: "Equal divisors", input: {n: 7, a: 5, b: 5}}
    ],
    randomInput() {
        return { n: 1 + roll(30), a: 2 + roll(10), b: 2 + roll(10) };
    },
    code: `class Solution {
public:
    int nthMagicalNumber(int n, int a, int b) {
        long long lcm = (long long)a * b / gcd(a, b);
        long long l = min(a, b);
        long long r = (long long)n * min(a, b);
        int mod = 1e9 + 7;

        while (l < r)
        {
            long long m = l + (r - l) / 2;

            if (m / a + m / b - m / lcm < n)
                l = m + 1;
            else
                r = m;
        }

        return r % mod;
    }
};`.split("\n"),
    trace
};
