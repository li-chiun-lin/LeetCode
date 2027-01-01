import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "866. Prime Palindrome";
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
    const show = playback();
    let seed = 1, p = 1, divisor = 0;
    const build = () => ({
        caption: "Minimum " + n, rows: [
            ["Seed", [seed], ["indigo"]],
            ["Mirror", [...String(p)], [...String(p)].map((_, i) => i < String(seed).length ? "brass" : "teal")],
            ["Value", [p], ["teal"]],
            ["Factor", [divisor || "—"], [divisor ? "crimson" : "neutral"]]
        ]
    });
    if (8 <= n && n <= 11) {
        p = 11;
        return show("COMPLETE", "11 is the only even-length prime palindrome.", build, 11);
    }
    function prime(x) {
        if (x < 2 || x % 2 === 0) {
            if (x > 2) divisor = 2;
            return x === 2;
        }
        for (let d = 3; d * d <= x; d += 2) {
            if (x % d === 0) {
                divisor = d;
                return false;
            }
        }
        return true;
    }
    for (; seed < 100000; seed++) {
        p = seed;
        for (let x = Math.floor(seed / 10); x; x = Math.floor(x / 10)) p = p * 10 + x % 10;
        divisor = 0;
        if (p < n) {
            show("BELOW LIMIT", p + " is smaller than " + n, build);
            continue;
        }
        if (prime(p)) return show("COMPLETE", p + " is the first qualifying prime.", build, p);
        show("REJECT", divisor ? p + " is divisible by " + divisor : "1 is not prime.", build);
    }
    return show("COMPLETE", "No prime found.", build, -1);
}

export default {
    id: 866, title, stageOnly: true,
    subtitle: "Mirror each seed around its last digit. Test candidates at or above the threshold by trial division.",
    fields: [
        { key: "n", type: "number", label: "Lower bound", placeholder: "6" }
    ],
    presets: [
        { name: "Small prime", input: { n: 6 } },
        { name: "Even length", input: { n: 8 } },
        { name: "Skip composites", input: { n: 120 } },
        { name: "Four digits", input: { n: 1000 } }
    ],
    randomInput() {
        return { n: 1 + roll(900) };
    },
    code: `class Solution {
    bool is_prime(int x)
    {
        if (x < 2 || x % 2 == 0)
            return x == 2;

        for (int i = 3; i * i <= x; i += 2)
            if (x % i == 0)
                return false;

        return true;
    }

    int make_pal(int x)
    {
        int y = x;
        int xx = x;

        while (xx /= 10)
            y = y * 10 + xx % 10;

        return y;
    }

public:
    int primePalindrome(int n) {
        if (8 <= n && n <= 11)
            return 11;

        for (int x = 1; x < 100000; ++x)
        {
            int p = make_pal(x);

            if (p >= n && is_prime(p))
                return p;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
