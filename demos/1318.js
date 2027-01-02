import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1318. Minimum Flips to Make a OR b Equal to c";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ a, b, c }) {
    if (![a, b, c].every(x => Number.isInteger(x) && x > 0 && x <= 1e9)) throw Error("Use positive integers up to 10⁹.");
    const show = playback(), costs = [];
    let count = 0;
    const build = () => {
        const bits = costs.slice(-8).map((_, i) => costs.length - 1 - i);
        const colors = bits.map(i => costs[i] ? "crimson" : "teal");
        return { caption: "Flips · " + count, rows: [
            ["Bit", bits], ["a", bits.map(i => (a >> i) & 1)], ["b", bits.map(i => (b >> i) & 1)],
            ["a OR b", bits.map(i => ((a | b) >> i) & 1), colors],
            ["c", bits.map(i => (c >> i) & 1), colors],
            ["Flips", bits.map(i => costs[i]), ["brass"]]
        ] };
    };
    let x = a, y = b, z = c;
    while (x || y || z) {
        const u = x & 1, v = y & 1, target = z & 1;
        const add = target === (u | v) ? 0 : target ? 1 : u + v;
        count += add;
        costs.push(add);
        show("BIT " + (costs.length - 1), !add ? "The OR already matches." : target
            ? "Set either input bit." : "Clear every set input bit in this column.", build);
        x >>= 1;
        y >>= 1;
        z >>= 1;
    }
    return show("COMPLETE", "Minimum flips · " + count, build, count);
}

export default {
    id: 1318, title, stageOnly: true,
    subtitle: "Compare low bits and shift all three numbers right.",
    fields: [
        {"key":"a","type":"number","label":"a","placeholder":"2"},
        {"key":"b","type":"number","label":"b","placeholder":"6"},
        {"key":"c","type":"number","label":"Target c","placeholder":"5"}
    ],
    presets: [
        {"name":"Mixed bits","input":{"a":2,"b":6,"c":5}},
        {"name":"Clear both","input":{"a":7,"b":7,"c":4}},
        {"name":"Already equal","input":{"a":1,"b":2,"c":3}}
    ],
    randomInput() {
        return { a: 1 + roll(63), b: 1 + roll(63), c: 1 + roll(63) };
    },
    code: `class Solution {
public:
    int minFlips(int a, int b, int c) {
        int cnt = 0;

        while (a || b || c)
        {
            int a1 = a & 1;
            int b1 = b & 1;
            int c1 = c & 1;

            if (c1 != (a1 | b1))
            {
                if (c1 == 1)
                {
                    // flip either a or b will do.
                    ++ cnt;
                }
                else
                {
                    // flip those pop bits of a and b.
                    cnt += a1 + b1;
                }
            }

            a >>= 1;
            b >>= 1;
            c >>= 1;
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
