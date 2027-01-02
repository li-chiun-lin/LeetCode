import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1492. The kth Factor of n";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ n, k }) {
    if (![n, k].every(x => Number.isInteger(x) && x > 0) || n > 100000)
        throw Error("Use positive integers with n ≤ 100000.");
    const show = playback(), factors = [];
    let i = 1;
    const build = () => [
        ["Test", [n + " % " + i, n % i], ["neutral", n % i ? "crimson" : "teal"]],
        ["Factors", factors, factors.map(x => x === i ? "brass" : "teal")],
        ["Rank left", [k], ["brass"]]
    ];
    for (; i <= n; ++i) {
        if (n % i) {
            show("SKIP", i + " leaves a remainder.", build);
            continue;
        }
        factors.push(i);
        if (--k === 0) return show("FOUND", "Rank reached at " + i + ".", build, i);
        show("FACTOR", i + " divides " + n + " evenly.", build);
    }
    i = n;
    return show("EXHAUSTED", "Too few factors. Return −1.", build, -1);
}

export default {
    id: 1492, title, stageOnly: true,
    subtitle: "Test divisors in order and reduce the remaining rank on each exact division.",
    fields: [
        {"key":"n","type":"number","label":"Number","placeholder":"12"},
        {"key":"k","type":"number","label":"Factor rank","placeholder":"4"}
    ],
    presets: [
        {"name":"Fourth factor","input":{"n":12,"k":4}},
        {"name":"Prime shortfall","input":{"n":13,"k":3}},
        {"name":"Unit","input":{"n":1,"k":1}}
    ],
    randomInput() {
        return { n: 5 + roll(20), k: 1 + roll(6) };
    },
    code: `class Solution {
public:
    int kthFactor(int n, int k) {
        for (int i = 1; i <= n; ++i)
            if (n % i == 0)
                if (-- k == 0)
                    return i;

        return -1;
    }
};`.split("\n"),
    trace
};
