import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1006. Clumsy Factorial";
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
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw Error("Use an integer from 1 to 10000.");
    const show = playback(), ops = ["×", "÷", "+", "−"];
    let sum = 0, buf = n, op = 0;
    const build = () => [
        ["Cycle", ops, ops.map((_, i) => n && i === op ? "brass" : "neutral")],
        ["Buffer", [buf], ["teal"]],
        ["Sum", [sum], ["indigo"]],
        ["Combined", [sum + buf], ["emerald"]]
    ];
    show("START", "Seed the buffer with " + n + ". Gold marks the next operator.", build);
    while (--n > 0) {
        const before = buf, symbol = ops[op];
        if (op === 0) buf *= n;
        else if (op === 1) buf = Math.trunc(buf / n);
        else {
            sum += buf;
            buf = op === 2 ? n : -n;
        }
        const note = op < 2 ? before + " " + symbol + " " + n + " → " + buf :
            "Commit " + before + " and start the next term at " + buf + ".";
        op = (op + 1) % 4;
        show(symbol + " " + n, note, build);
    }
    return show("COMPLETE", sum + " + (" + buf + ") = " + (sum + buf), build, sum + buf);
}

export default {
    id: 1006, title, stageOnly: true,
    subtitle: "Accumulate products in a signed buffer and commit it at each plus or minus.",
    fields: [
        { key: "n", type: "number", label: "Starting integer", placeholder: "10" }
    ],
    presets: [
        { name: "Full cycle", input: { n: 10 } },
        { name: "Short product", input: { n: 4 } },
        { name: "Single term", input: { n: 1 } }
    ],
    randomInput() {
        return { n: 1 + roll(16) };
    },
    code: `class Solution {
public:
    int clumsy(int n) {
        int sum = 0;
        int buf = n;
        int op = 0;

        while (-- n > 0)
        {
            if (op == 0)
                buf *= n;
            else if (op == 1)
                buf /= n;
            else if (op == 2)
            {
                sum += buf;
                buf = n;
            }
            else
            {
                sum += buf;
                buf = -n;
            }

            op = (op + 1) % 4;
        }

        return sum + buf;
    }
};`.split("\n"),
    trace
};
