import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1518. Water Bottles";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ numBottles, numExchange }) {
    const show = playback();
    if (!Number.isSafeInteger(numBottles) || numBottles < 1 || !Number.isSafeInteger(numExchange) || numExchange < 2)
        throw Error("Use positive integers with at least two empties per refill.");
    let total = numBottles, empty = total, batch = 0, spare = 0;
    const build = () => [
        ["Rate", [numExchange + " → 1"]],
        ["Refills", [batch], ["brass"]],
        ["Spare", [spare]],
        ["Empty", [empty], ["teal"]],
        ["Drunk", [total], ["emerald"]]
    ];
    show("DRINK", "Drink all " + total + " starting bottles.", build);
    while (empty >= numExchange) {
        batch = Math.floor(empty / numExchange);
        spare = empty % numExchange;
        total += batch;
        empty = spare + batch;
        show("EXCHANGE", spare + " spare + " + batch + " newly emptied = " + empty + " empties.", build);
    }
    return show("COMPLETE", empty + " < " + numExchange + ". Stop after " + total + " bottles.", build, total);
}

export default {
    id: 1518, title, stageOnly: true,
    subtitle: "Carry spare empties into each new round.",
    fields: [
        {"key":"numBottles","type":"number","label":"Full bottles","placeholder":"15"},
        {"key":"numExchange","type":"number","label":"Empties per refill","placeholder":"4"}
    ],
    presets: [
        {"name":"Carry","input":{"numBottles":15,"numExchange":4}},
        {"name":"Exact","input":{"numBottles":9,"numExchange":3}},
        {"name":"No refill","input":{"numBottles":2,"numExchange":5}}
    ],
    randomInput() {
        return { numBottles: 3 + roll(28), numExchange: 2 + roll(5) };
    },
    code: `class Solution {
public:
    int numWaterBottles(int numBottles, int numExchange) {
        int ret = numBottles;
        int emp = numBottles;
        int ech = 0;

        while (emp >= numExchange)
        {
            ech = emp / numExchange;
            ret += ech;
            emp = (emp % numExchange) + ech;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
