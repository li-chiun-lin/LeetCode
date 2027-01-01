import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1221. Split a String in Balanced Strings";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 345;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function strip(width, pill, values, index, colors) {
    const count = Math.min(values.length, width === 420 ? 6 : 12);
    const start = Math.max(0, Math.min(index - Math.floor(count / 2), values.length - count));
    const pitch = Math.min(88, (width - 32) / count);
    for (let j = 0; j < count; j++) {
        const i = start + j;
        pill(width / 2 + (j - (count - 1) / 2) * pitch, 92, pitch - 5, values[i],
            i === index ? "brass" : colors(i));
    }
}


function plot(svg, width, pill, { s, index, balances, count }) {
    strip(width, pill, s, index, i => i > index ? "neutral" : balances[i + 1] === 0 ? "emerald" : "indigo");
    const points = balances.slice(-30);
    const scale = 48 / Math.max(1, ...points.map(Math.abs));
    const dx = (width - 56) / Math.max(1, points.length - 1);
    svg.appendChild(svgEl("line", { x1: 20, x2: width - 20, y1: 180, y2: 180, stroke: TONES.neutral.border }));
    svg.appendChild(svgEl("polyline", { points: points.map((v, i) => [28 + i * dx, 180 - v * scale]).join(" "),
        fill: "none", stroke: TONES.indigo.fg, "stroke-width": 3 }));
    points.forEach((v, i) => svg.appendChild(svgEl("circle", {
        cx: 28 + i * dx, cy: 180 - v * scale, r: 5, fill: v ? TONES.brass.fg : TONES.emerald.fg
    })));
    pill(width / 2 - 94, 257, 170, "Balance " + balances.at(-1), "indigo");
    pill(width / 2 + 94, 257, 170, "Splits " + count, "emerald");
}

function trace({ s }) {
    if (!/^[LR]+$/.test(s) || s.split("L").length !== s.split("R").length)
        throw Error("Enter equal numbers of L and R.");
    const show = playback(), balances = [0];
    let balance = 0, count = 0;
    for (let index = 0; index < s.length; index++) {
        balance += s[index] === "R" ? 1 : -1;
        balances.push(balance);
        if (!balance) count++;
        show(balance ? "SCAN" : "SPLIT", balance ? s[index] + " brings the balance to " + balance
            : "Equal counts · cut after character " + (index + 1), () => ({ s, index, balances, count }));
    }
    return show("COMPLETE", "Maximum balanced pieces · " + count, () => ({ s, index: s.length, balances, count }), count);
}

export default {
    id: 1221, title, stageOnly: true,
    subtitle: "Count a split each time the running balance returns to zero.",
    fields: [
        {"key":"s","type":"text","label":"Balanced string","placeholder":"RLRRLLRLRL"}
    ],
    presets: [
        {"name":"Four groups","input":{"s":"RLRRLLRLRL"}},
        {"name":"Nested","input":{"s":"LLLLRRRR"}},
        {"name":"Alternating","input":{"s":"LRLRLR"}}
    ],
    randomInput() {
        const pairs = 2 + roll(6);
        const chars = [..."L".repeat(pairs), ..."R".repeat(pairs)];
        for (let i = chars.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [chars[i], chars[j]] = [chars[j], chars[i]];
        }
        return { s: chars.join("") };
    },
    code: `class Solution {
public:
    int balancedStringSplit(string s) {
        int lr = 0;
        int cnt = 0;

        for (int i = 0; i < s.size(); ++i)
        {
            if (s[i] == 'R')
                ++ lr;
            else
                -- lr;

            cnt += lr == 0;
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
