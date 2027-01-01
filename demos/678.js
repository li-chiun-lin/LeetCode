import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, PALETTE } from "../site/atelier_svg.js";

const title = "678. Valid Parenthesis String";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {chars, cursor, l, r, scale}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const pitch = Math.min(64, (width-48) / Math.max(chars.length,1));
    [...chars].forEach((ch,k) => pill(mid + (k-(chars.length-1)/2)*pitch, 122, pitch-4, ch,
        k === cursor ? "brass" : k < cursor ? "teal" : "neutral"));
    const x = v => 50 + (v+1) * (width-100) / (scale+1);
    drawCard(svg, 48, 219, width-96, 8, PALETTE.borderStrong);
    if (r >= 0) drawCard(svg, x(l)-4, 214, x(r)-x(l)+8, 18, PALETTE.teal, 2, PALETTE.tealGlow);
    for (const v of new Set([-1,0,l,r,scale])) {
        svg.appendChild(svgEl("circle", {cx:x(v), cy:223, r:6,
            fill:v < 0 ? PALETTE.crimson : v === l || v === r ? PALETTE.tealBright : PALETTE.textMuted}));
    }
    pill(mid-86, 293, 156, "min l = " + l, "indigo");
    pill(mid+86, 293, 156, "max r = " + r, r < 0 ? "crimson" : "teal");
    pill(mid, 177, 300, r < 0 ? "Impossible prefix" : "Possible open counts");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 678,
    title,
    subtitle: "Track the minimum and maximum unmatched opens. Stop if the upper bound falls below zero.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Parentheses and stars","type":"text","placeholder":"(*))"}
    ],
    presets: [
        {"name":"Flexible close","input":{"s":"(*))"}},
        {"name":"Impossible prefix","input":{"s":"*)())"}},
        {"name":"Opens remain","input":{"s":"((*)("}},
        {"name":"Empty","input":{"s":""}}
    ],
    randomInput() {
        return {s: "(" + Array.from({length: 7}, () => "()*"[roll(3)]).join("") + ")"};
    },
    code: `class Solution {
public:
    bool checkValidString(string s) {
        int l = 0;
        int r = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : s)
        {
            l += c == '(' ? 1 : -1;
            r += c != ')' ? 1 : -1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (r < 0)
                break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            l = max(l, 0);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return l == 0;
    }
};`.split("\n"),
    trace({s}) {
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

        if (typeof s !== "string" || /[^()*]/.test(s)) throw Error("Use only (, ) and *.");
        let l = 0, r = 0, i = -1;
        function frame(phase, note) {
            const start = Math.max(0, Math.min(i-5, s.length-10));
            show(phase, note, {chars:s.slice(start,start+10), cursor:i-start, l, r, scale:Math.max(1,s.length)});
        }
        frame("START", "Both bounds start at zero.");
        for (const c of s) {
            ++i;
            l += c === "(" ? 1 : -1;
            r += c !== ")" ? 1 : -1;
            if (r < 0) {
                frame("BREAK", "Too many closing parentheses.");
                break;
            }
            l = Math.max(l, 0);
            frame("UPDATE", c === "*" ? "A star widens the range." : "Read " + c + " at index " + i);
        }
        const result = l === 0;
        frame("COMPLETE", "l == 0 returns " + result);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
