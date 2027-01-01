import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1033. Moving Stones Until Consecutive";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

function plot(svg, width, { s, gaps }) {
    const x = i => width / 2 + (i - 1) * (width - 144) / 2;
    svg.appendChild(svgEl("line", { x1: x(0), x2: x(2), y1: 146, y2: 146, stroke: TONES.indigo.border }));
    s.forEach((v, i) => pill(svg, x(i), 146, 64, v, "brass"));
    gaps.forEach((g, i) => pill(svg, x(i + 0.5), 211, 118, "gap " + g, g <= 2 ? "teal" : "indigo"));
}

function trace({ a, b, c }) {
    const show = playback(), s = [a,b,c].sort((x,y) => x - y);
    const left = s[1] - s[0], right = s[2] - s[1];
    if (!left || !right) throw Error("Use three distinct positions.");
    const build = () => ({ s, gaps: [left, right] });
    show("SORT", "Measure each distance between neighbors.", "3 stones", build);
    const min = left === 1 && right === 1 ? 0 : left <= 2 || right <= 2 ? 1 : 2;
    show("MINIMUM", ["Already consecutive.", "One move can complete a run.", "Both gaps exceed two. Move both endpoints."][min], "Minimum " + min, build);
    const max = s[2] - s[0] - 2;
    return show("COMPLETE", "Maximum = " + s[2] + " − " + s[0] + " − 2 = " + max, "Min " + min + " · Max " + max, build, [min,max]);
}

export default {
    id: 1033, title, stageOnly: true,
    subtitle: "Sort the stones and measure the two gaps.",
    fields: [
        {"key":"a","type":"number","label":"Stone a","placeholder":"5"},
        {"key":"b","type":"number","label":"Stone b","placeholder":"1"},
        {"key":"c","type":"number","label":"Stone c","placeholder":"3"}
    ],
    presets: [
        {"name":"One hole","input":{"a":5,"b":1,"c":3}},
        {"name":"Wide gaps","input":{"a":1,"b":6,"c":10}},
        {"name":"Packed","input":{"a":4,"b":2,"c":3}}
    ],
    randomInput() {
        const a = 1 + roll(8), b = a + 1 + roll(5);
        return { a, b, c: b + 1 + roll(5) };
    },
    code: `class Solution {
public:
    vector<int> numMovesStones(int a, int b, int c) {
        vector<int> s = {a, b, c};
        sort(begin(s), end(s));

        int left = s[1] - s[0];
        int right = s[2] - s[1];
        int m = 0;

        if (left == 1 && right == 1)
            m = 0;
        else if (left <= 2 || right <= 2)
            m = 1;
        else
            m = 2;

        return {m, s[2] - s[0] - 2};
    }
};`.split("\n"),
    trace
};
