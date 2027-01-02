import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1359. Count All Valid Pickup and Delivery Options";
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

export function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 500) throw Error("Use 1 to 500 orders.");
    const show = playback(), stack = [], mod = 1000000007;
    let value = 1, equation = "";
    const build = () => ["Orders " + n,
        ["Call stack", stack.slice(-6), stack.slice(-6).map((_, i, a) => i === a.length - 1 ? "brass" : "neutral")],
        ["Product", [equation], ["teal"]],
        ["Modulus", [mod]],
        ["Ways", [value], ["emerald"]]
    ];
    function countOrders(k) {
        stack.push(k);
        if (k === 1) {
            equation = "1 pickup before 1 delivery";
            show("BASE", "One order has one valid sequence.", build);
            stack.pop();
            return 1;
        }
        const t = k * (2 * k - 1) % mod;
        equation = k + " × " + (2 * k - 1) + " = " + t;
        show("DESCEND", "Choose two ordered slots among " + (2 * k) + " positions.", build);
        const previous = countOrders(k - 1);
        equation = t + " × " + previous;
        value = t * previous % mod;
        show("RETURN", "Multiply by the smaller count and take the modulus.", build);
        stack.pop();
        return value;
    }
    const result = countOrders(n);
    return show("COMPLETE", "Valid sequences modulo " + mod + " · " + result, build, result);
}

export default {
    id: 1359, title, stageOnly: true,
    subtitle: "Count placements of the new pickup and delivery, then multiply as the recursion returns.",
    fields: [
        {key: "n", type: "number", label: "Orders"}
    ],
    presets: [
        {name: "Three orders", input: {n: 3}},
        {name: "Base case", input: {n: 1}},
        {name: "Modulo wrap", input: {n: 9}}
    ],
    randomInput() {
        return { n: 1 + roll(12) };
    },
    code: `class Solution {
public:
    int m = 1e9 + 7;
    int countOrders(int n) {
        if (n == 1)
            return 1;

        long long t = (n * (2 * n - 1)) % m;

        return (t * countOrders(n - 1)) % m;
    }
};`.split("\n"),
    trace
};
