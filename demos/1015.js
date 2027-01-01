import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1015. Smallest Integer Divisible by K";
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
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

export function trace({ k }) {
    if (!Number.isInteger(k) || k < 1) throw Error("Enter a positive divisor.");
    const show = playback(), hit = new Set(), history = [];
    let len = 1, n = 1;
    while (true) {
        const before = n;
        n %= k;
        history.push(n);
        const repeat = hit.has(n);
        const rows = () => {
            const recent = history.slice(-8);
            const colors = recent.map((r, i) => i === recent.length - 1 || r === n
                ? repeat ? "crimson" : n ? "brass" : "emerald" : "neutral");
            return [
                ["Ones", [len > 16 ? "111…" + "1".repeat(8) : "1".repeat(len)]],
                ["Reduce", [before + " % " + k + " = " + n], ["teal"]],
                ["Length", recent.map((_, i) => len - recent.length + i + 1), colors],
                ["Mod " + k, recent, colors]
            ];
        };
        if (repeat) return show("CYCLE", "Remainder " + n + " repeats. Return −1.", rows, -1);
        if (!n) return show("COMPLETE", "First zero remainder at length " + len + ".", rows, len);
        hit.add(n);
        show("APPEND", "Append 1 to the remainder · " + n + " × 10 + 1", rows);
        n = n * 10 + 1;
        len++;
    }
}

export default {
    id: 1015, title, stageOnly: true,
    subtitle: "Append a one to each remainder. Stop at zero or the first repeated remainder.",
    fields: [
        {"key":"k","type":"number","label":"Divisor","placeholder":"7"}
    ],
    presets: [
        {"name":"Six ones","input":{"k":7}},
        {"name":"Cycle","input":{"k":6}},
        {"name":"Immediate","input":{"k":1}}
    ],
    randomInput() {
        return { k: 1 + roll(29) };
    },
    code: `class Solution {
public:
    int smallestRepunitDivByK(int k) {
        int len = 1;
        long n = 1;

        map<int, bool> hit;

        while (! hit[n %= k])
        {
            if (n == 0)
                return len;

            hit[n] = true;

            n *= 10;
            ++ n;
            ++ len;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
