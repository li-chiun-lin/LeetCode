import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1362. Closest Divisors";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

export function trace({ num }) {
    if (!Number.isInteger(num) || num < 1 || num > 1e9) throw Error("Use an integer from 1 to 10⁹.");
    const show = playback(), n1 = num + 1, n2 = num + 2;
    let i = Math.floor(Math.sqrt(n2)), r1, r2, pair = [];
    const build = () => ["Divisor " + i,
        ...[n1, n2].map((v, j) => {
            const r = j ? r2 : r1;
            return ["num + " + (j + 1), [v + " % " + i, r ?? "·"],
                ["indigo", r === 0 ? "emerald" : r == null ? "neutral" : "brass"]];
        }),
        ["Factors", pair, ["teal", "teal"]]
    ];
    show("START", "Start at floor(√" + n2 + ") = " + i + ".", build);
    for (; i > 0; i--) {
        r1 = n1 % i;
        r2 = r1 ? n2 % i : undefined;
        if (!r1 || !r2) {
            const product = r1 ? n2 : n1;
            pair = [i, product / i];
            return show("COMPLETE", pair.join(" × ") + " = " + product, build, pair);
        }
        show("DECREMENT", "Both remainders are positive. Try " + (i - 1) + ".", build);
    }
    return show("COMPLETE", "No divisor found.", build, []);
}

export default {
    id: 1362, title, stageOnly: true,
    subtitle: "Scan down from the square root of num + 2. Test num + 1 first at each divisor.",
    fields: [
        {key: "num", type: "number", label: "Number"}
    ],
    presets: [
        {name: "Square", input: {num: 8}},
        {name: "Second product", input: {num: 123}},
        {name: "Several trials", input: {num: 999}}
    ],
    randomInput() {
        return { num: 1 + roll(1000) };
    },
    code: `class Solution {
public:
    vector<int> closestDivisors(int num) {
        int n1 = num + 1;
        int n2 = num + 2;

        for (int i = sqrt(n2); i > 0; --i)
        {
            if (n1 % i == 0)
                return {i, n1 / i};
            if (n2 % i == 0)
                return {i, n2 / i};
        }

        return {};
    }
};`.split("\n"),
    trace
};
