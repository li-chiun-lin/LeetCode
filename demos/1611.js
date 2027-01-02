import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1611. Minimum One Bit Operations to Make Integers Zero";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1611 Bit recurrence" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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
    if (!Number.isInteger(n) || n < 0 || n > 30) throw Error("Choose 0 to 30 for a signed 32-bit result.");
    const show = playback(), stack = [], values = [];
    const build = () => [
        ["Calls", stack.slice(-8), stack.slice(-8).map((_, i, a) => i === a.length - 1 ? "brass" : "neutral")],
        ["Returns", values.slice(-6), values.slice(-6).map(() => "teal")]
    ];
    function solve(x) {
        stack.push(x);
        if (x) show("CALL", "Evaluate f(" + (x - 1) + ") first.", build);
        const prev = x ? solve(x - 1) : 0;
        const value = x ? 2 * prev + 1 : 1;
        values.push("f(" + x + ")=" + value);
        show(x ? "RETURN" : "BASE", x ? "2 x " + prev + " + 1 = " + value : "The C++ base case returns 1.", build);
        stack.pop();
        return value;
    }
    const result = solve(n);
    return show("COMPLETE", "f(" + n + ") = " + result, build, result);
}

export default {
    id: 1611, title, stageOnly: true,
    subtitle: "Follow the stored recurrence f(0) = 1 and f(n) = 2 f(n - 1) + 1.",
    fields: [
        {"key":"n","type":"number","label":"Integer from 0 to 30","placeholder":"4"}
    ],
    presets: [
        {"name":"Four levels","input":{"n":4}},
        {"name":"Base case","input":{"n":0}},
        {"name":"First return","input":{"n":1}}
    ],
    randomInput() {
        return { n: roll(9) };
    },
    code: `class Solution {
public:
    int minimumOneBitOperations(int n) {
        if (n == 0)
            return 1;

        return 2 * minimumOneBitOperations(n - 1) + 1;
    }
};`.split("\n"),
    trace
};
