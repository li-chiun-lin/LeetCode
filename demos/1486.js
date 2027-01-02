import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1486. XOR Operation in an Array";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ n, start }) {
    const show = playback(), terms = [];
    const digits = (start + 2 * (n - 1)).toString(2).length;
    const bits = x => x.toString(2).padStart(digits, "0").split("");
    let ret = 0;
    for (let i = 0; i < n; i++) {
        const before = ret, term = start + 2 * i;
        terms.push(term);
        ret ^= term;
        show("INDEX " + i, before + " XOR " + term + " = " + ret, [
            ["Terms", terms, terms.map((_, j) => j === i ? "brass" : "neutral")],
            ["Before", bits(before)],
            ["XOR", bits(term), bits(term).map(b => b === "1" ? "brass" : "neutral")],
            ["After", bits(ret), bits(term).map(b => b === "1" ? "teal" : "neutral")]
        ]);
    }
    return show("COMPLETE", "A bit stays set after an odd number of ones.",
        [["Terms", terms], ["Binary", bits(ret)], ["Decimal", [ret], ["emerald"]]], ret);
}

export default {
    id: 1486, title, stageOnly: true,
    subtitle: "Generate terms two apart and fold them into a bitwise XOR.",
    fields: [
        {"key":"n","type":"number","label":"Length","placeholder":"5"},
        {"key":"start","type":"number","label":"Starting value","placeholder":"0"}
    ],
    presets: [
        {"name":"Even terms","input":{"n":5,"start":0}},
        {"name":"Odd terms","input":{"n":4,"start":3}},
        {"name":"Single term","input":{"n":1,"start":7}}
    ],
    randomInput() {
        return { n: 3 + roll(5), start: roll(16) };
    },
    code: `class Solution {
public:
    int xorOperation(int n, int start) {
        int ret = 0;

        for (int i = 0; i < n; ++i)
            ret ^= start + (2 * i);

        return ret;
    }
};`.split("\n"),
    trace
};
