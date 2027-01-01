import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1175. Prime Arrangements";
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
        const { rows, data } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 338;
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
                plot(svg, width, data);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

function plot(svg, width, { sieve, limit }) {
    const n = sieve.length - 1, columns = Math.min(10, n), rows = Math.ceil(n / columns);
    const dx = Math.min(62, (width - 56) / columns), dy = Math.min(48, 250 / rows);
    for (let i = 1; i <= n; i++) {
        const x = width / 2 + ((i - 1) % columns + .5 - columns / 2) * dx;
        const y = 206 + (Math.floor((i - 1) / columns) + .5 - rows / 2) * dy;
        const tone = !sieve[i] ? TONES.indigo : i <= limit ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, dx - 4, dy - 4, i, { ...tone, fontSize: 14 });
        if (!sieve[i] && i > 1) svg.appendChild(svgEl("line", {
            x1: x - 11, y1: y + 7, x2: x + 11, y2: y - 7, stroke: tone.border
        }));
    }
}

export function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 100) throw Error("Enter an integer from 1 to 100.");
    const sieve = Array(n + 1).fill(true), show = playback();
    sieve[0] = sieve[1] = false;
    let primes = 0, result = 1;
    function build(limit) {
        return {
            data: { sieve, limit },
            rows: [
                ["Primes", [primes], ["teal"]],
                ["Other", [limit === n ? n - primes : "pending"], ["indigo"]],
                ["Product", [result], ["emerald"]]
            ]
        };
    }
    for (let i = 2; i <= n; i++) {
        if (!sieve[i]) continue;
        primes++;
        for (let j = 2 * i; j <= n; j += i) sieve[j] = false;
        show("SIEVE", "Keep " + i + " and cross out its larger multiples.", () => build(i));
    }
    for (const [group, size] of [["Prime", primes], ["Other", n - primes]]) {
        for (let k = size; k > 0; k--) {
            const prev = result;
            result = (result * k) % 1000000007;
            show(group.toUpperCase(), prev + " × " + k + " mod 1,000,000,007 = " + result, () => build(n));
        }
    }
    return show("COMPLETE", primes + "! × " + (n - primes) + "! modulo 1,000,000,007 = " + result,
        () => build(n), result);
}

export default {
    id: 1175, title, stageOnly: true,
    subtitle: "Sieve the prime indices, then multiply the two group factorials modulo 1,000,000,007.",
    fields: [
        {"key":"n","type":"number","label":"Upper bound (1–100)","placeholder":"5"}
    ],
    presets: [
        {"name":"Two primes","input":{"n":5}},
        {"name":"Cross out multiples","input":{"n":12}},
        {"name":"One slot","input":{"n":1}},
        {"name":"Modulo","input":{"n":25}}
    ],
    randomInput() {
        return { n: 2 + roll(19) };
    },
    code: `class Solution {
public:
    int numPrimeArrangements(int n) {
        vector<bool> sieve(n + 1, true);
        sieve[0] = false;
        sieve[1] = false;
        int cp = 0;

        for (int i = 2; i <= n; ++i)
            if (sieve[i])
            {
                ++ cp;
                for (int j = i + i; j <= n; j += i)
                    sieve[j] = false;
            }

        int cn = n - cp;
        long long ret = 1;

        while (cp)
        {
            ret = (ret * cp) % 1000000007;
            -- cp;
        }

        while (cn)
        {
            ret = (ret * cn) % 1000000007;
            -- cn;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
