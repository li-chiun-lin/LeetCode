import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1475. Final Prices With a Special Discount in a Shop";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ prices }) {
    const show = playback();
    const result = [...prices], stack = [];
    let current = -1, discounted = -1;
    const build = () => [
        ["Index", prices.map((_, i) => i), prices.map((_, i) => stack.includes(i) ? "teal" : "neutral")],
        ["Original", prices, prices.map((_, i) => i === current ? "brass" : "neutral")],
        ["Stack", stack, stack.map(() => "teal")],
        ["Pay", result, result.map((_, i) => i === discounted ? "emerald" : "neutral")]
    ];
    for (let i = 0; i < result.length; i++) {
        current = i;
        while (stack.length && result[stack.at(-1)] >= result[i]) {
            discounted = stack.pop();
            result[discounted] -= result[i];
            show("DISCOUNT", prices[discounted] + " − " + result[i] + " = " + result[discounted], build);
        }
        discounted = -1;
        stack.push(i);
        show("PUSH", "Index " + i + " awaits a price ≤ " + result[i] + ".", build);
    }
    current = -1;
    return show("COMPLETE", "Stack items keep their original prices.", build, result);
}

export default {
    id: 1475, title, stageOnly: true,
    subtitle: "Store unresolved indices on a stack. Each lower or equal price discounts every eligible top item.",
    fields: [
        {"key":"prices","type":"array","label":"Item prices","placeholder":"8,4,6,2,3"}
    ],
    presets: [
        {"name":"Mixed discounts","input":{"prices":[8,4,6,2,3]}},
        {"name":"Equal prices","input":{"prices":[10,1,1,6]}},
        {"name":"No discounts","input":{"prices":[1,2,3,4,5]}}
    ],
    randomInput() {
        return { prices: Array.from({ length: 6 }, () => 1 + roll(12)) };
    },
    code: `class Solution {
public:
    vector<int> finalPrices(vector<int>& prices) {
        stack<int> stk;  // Monotonic stack to store indices
        for (int i = 0; i < prices.size(); ++i) {
            while (!stk.empty() && prices[stk.top()] >= prices[i]) {
                prices[stk.top()] -= prices[i];
                stk.pop();
            }
            stk.push(i);
        }
        return prices;
    }
};`.split("\n"),
    trace
};
