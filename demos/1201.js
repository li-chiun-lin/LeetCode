import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1201. Ugly Number III";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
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

function lcm(x, y) {
    let a = x, b = y;
    while (b) [a, b] = [b, a % b];
    return x * y / a;
}

export function trace({ n, a, b, c }) {
    if (![n, a, b, c].every(x => Number.isInteger(x) && x > 0)) throw Error("Use positive integers.");
    const show = playback();
    const [x, y, z] = [a, b, c].map(BigInt);
    const bc = lcm(y, z);
    const divisors = [x, y, z, lcm(x, y), bc, lcm(x, z), lcm(x, bc)];
    let l = 1, r = 2e9;
    function probe(m) {
        const terms = divisors.map(d => Number(BigInt(m) / d));
        const [u, v, w, ab, bc, ac, abc] = terms;
        const count = u + v + w - (ab + bc + ac) + abc;
        const low = count < n;
        show(low ? "RAISE LEFT" : "LOWER RIGHT",
            low ? "Too few. Discard through the midpoint." : "Keep the midpoint as a possible answer.", () => [
                ["Left", [l]], ["Mid", [m], ["brass"]], ["Right", [r]],
                ["+ a b c", terms.slice(0, 3), Array(3).fill("teal")],
                ["− pairs", terms.slice(3, 6), Array(3).fill("crimson")],
                ["+ triple", [abc], ["teal"]],
                ["Count", [count, "need " + n], [low ? "crimson" : "emerald"]]
            ]);
        return low;
    }
    while (l < r) {
        const mid = l + Math.floor((r - l) / 2);
        if (probe(mid)) l = mid + 1;
        else r = mid;
    }
    return show("COMPLETE", "First bound with at least " + n + " multiples.", () => [
        ["Divisors", [a, b, c]], ["Rank", [n]], ["Left = right", [l], ["emerald"]]
    ], l);
}

export default {
    id: 1201, title, stageOnly: true,
    subtitle: "Count multiples by inclusion and exclusion to locate the first qualifying bound.",
    fields: [
        {"key":"n","type":"number","label":"Rank","placeholder":"3"},
        {"key":"a","type":"number","label":"Divisor a","placeholder":"2"},
        {"key":"b","type":"number","label":"Divisor b","placeholder":"3"},
        {"key":"c","type":"number","label":"Divisor c","placeholder":"5"}
    ],
    presets: [
        {"name":"Early tie","input":{"n":3,"a":2,"b":3,"c":5}},
        {"name":"Nested","input":{"n":7,"a":2,"b":4,"c":8}},
        {"name":"Shared factors","input":{"n":12,"a":6,"b":10,"c":15}}
    ],
    randomInput() {
        return { n: 1 + roll(50), a: 1 + roll(9), b: 1 + roll(9), c: 1 + roll(9) };
    },
    code: `class Solution {
public:
    int nthUglyNumber(int n, int a, int b, int c) {
        int l = 1;
        int r = 2e9;
        long long ab = (long long)a * b / gcd(a, b);
        long long bc = (long long)b * c / gcd(b, c);
        long long ac = (long long)a * c / gcd(a, c);
        long long abc = (long long)a * bc / gcd(a, bc);

        while (l < r)
        {
            long long m = l + (r - l) / 2;
            int cnt = m / a + m / b + m / c - (m / ab + m / bc + m / ac) + m / abc;

            if (cnt < n)
                l = m + 1;
            else
                r = m;
        }

        return l;
    }
};`.split("\n"),
    trace
};
