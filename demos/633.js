import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({c, l, r}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 350, note);
    drawAtelierHeader(svg, {width: w, title: "633. Sum of Square Numbers", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Square pointers", "indigo", 14);
    const x = v => 38 + (w - 76) * v / Math.max(1, Math.floor(Math.sqrt(c)));
    svg.appendChild(svgEl("line", {x1: 38, x2: w - 38, y1: 149, y2: 149, stroke: TONES.neutral.border, "stroke-width": 4}));
    drawArrowSegment(svg, [x(l), 112], [x(l), 147], TONES.teal.border);
    drawArrowSegment(svg, [x(r), 186], [x(r), 151], TONES.brass.border);
    pill(Math.max(76, Math.min(w - 76, x(l))), 92, 132, "l = " + l, "teal");
    pill(Math.max(76, Math.min(w - 76, x(r))), 206, 132, "r = " + r, "brass");
    const m = l*l + r*r;
    pill(mid, 262, w - 44, l*l + " + " + r*r + " = " + m + (m === c ? " = " : m < c ? " < " : " > ") + c, "indigo");
    pill(mid, 314, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 633,
    title: "633. Sum of Square Numbers",
    subtitle: "Start at zero and the integer square root. Move one endpoint after each comparison.",
    stageOnly: true,
    fields: [
        {"key":"c","type":"number","label":"Target c","placeholder":"65"}
    ],
    presets: [
        {"name":"Move both ways","input":{"c":65}},
        {"name":"Equal roots","input":{"c":18}},
        {"name":"No pair","input":{"c":27}},
        {"name":"Origin","input":{"c":0}}
    ],
    randomInput() {
        return {c: roll(401)};
    },
    code: `class Solution {
public:
    bool judgeSquareSum(int c) {
        long long l = 0;
        long long r = sqrt(c);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (l <= r)
        {
            long long m = l * l + r * r;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (m < c)
                ++ l;
            else if (m > c)
                -- r;
            else
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace({c}) {
        const {show, finish} = playback();
        if (!Number.isInteger(c) || c < 0) throw Error("Use a nonnegative integer.");
        let l = 0, r = Math.floor(Math.sqrt(c));
        const snap = () => ({c, l, r});
        show("BOUND", "Start with the largest possible right root.", snap);
        while (l <= r) {
            const m = l*l + r*r;
            if (m < c) {
                show("RAISE LEFT", "The sum is small. Increase l.", snap);
                ++l;
            } else if (m > c) {
                show("LOWER RIGHT", "The sum is large. Decrease r.", snap);
                --r;
            } else return finish(true, l + "² + " + r + "² = " + c, snap);
        }
        return finish(false, "Pointers crossed · no matching pair.", snap);
    }
};
