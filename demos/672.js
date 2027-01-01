import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, PALETTE } from "../site/atelier_svg.js";

const title = "672. Bulb Switcher II";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {n, presses, result}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    pill(mid, 102, 324, "n = " + n + "    presses = " + presses, "indigo");
    // Representative prefixes for each closed-form case.
    const strips = {
        1:["111"], 2:["1","0"], 3:["00","10","01"],
        4:n === 2 ? ["00","10","01","11"] : ["000","101","010","011"],
        7:["111","010","101","100","110","001","000"],
        8:["000","001","010","011","100","101","110","111"]
    };
    const rows = strips[result] ?? ["111"];
    rows.forEach((bits, i) => {
        const x = mid + (i % 2 - 0.5) * width * 0.44;
        const y = 154 + 44 * Math.floor(i / 2);
        const shown = bits.slice(0, n);
        drawCard(svg, x - 78, y - 19, 156, 38, PALETTE.borderStrong);
        [...shown].forEach((bit, j) => {
            const cx = x + (j - (shown.length - 1) / 2) * 42;
            svg.appendChild(svgEl("circle", {cx, cy:y, r:12, fill:bit === "1" ? PALETTE.brassBright : PALETTE.cardInner, stroke:PALETTE.brass}));
        });
    });
    pill(mid, 326, 330, n > 3 ? "First three bulbs · gold is on" : "Gold is on", "brass");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 672,
    title,
    subtitle: "Select the closed-form count by bulb count and number of presses.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"Bulbs","type":"number","placeholder":"5"},
        {"key":"presses","label":"Presses","type":"number","placeholder":"2"}
    ],
    presets: [
        {"name":"Two presses","input":{"n":5,"presses":2}},
        {"name":"One bulb","input":{"n":1,"presses":5}},
        {"name":"Two bulbs","input":{"n":2,"presses":1}},
        {"name":"Untouched","input":{"n":6,"presses":0}}
    ],
    randomInput() {
        return {n: 1 + roll(10), presses: roll(6)};
    },
    code: `class Solution {
public:
    int flipLights(int n, int presses) {
        if (n == 0 || presses == 0)
            return 1;

        if (n == 1)
            return 2;

        if (n == 2)
            return presses == 1 ? 3 : 4;

        if (presses == 1)
            return 4;

        return presses == 2 ? 7 : 8;
    }
};`.split("\n"),
    trace({n, presses}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        if (!Number.isInteger(n) || n < 1 || !Number.isInteger(presses) || presses < 0)
            throw Error("Use positive n and nonnegative integer presses.");
        show("START", "All bulbs start on.", {n, presses});
        let result;
        if (n === 0 || presses === 0) result = 1;
        else if (n === 1) result = 2;
        else if (n === 2) result = presses === 1 ? 3 : 4;
        else if (presses === 1) result = 4;
        else result = presses === 2 ? 7 : 8;
        show("CASE", presses === 0 ? "No switch changes." : n < 3 ? "Use the small bulb count case." : "One, two or more presses?", {n, presses, result});
        show("COMPLETE", result + " distinct configurations", {n, presses, result});
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
