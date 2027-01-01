import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "856. Score of Parentheses";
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
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { s, left, right, end, formula }, pill) {
    const cols = Math.min(13, s.length || 1);
    const pitch = Math.min(46, (width - 48) / cols);
    [...s].forEach((c, i) => {
        const tone = i < left || i > right ? "neutral" : i === left || i === end ? "brass" : i < end ? "teal" : "indigo";
        pill(width / 2 + (i % cols + 0.5 - cols / 2) * pitch, 94 + Math.floor(i / cols) * 43, pitch - 3, c, tone);
    });
    pill(width / 2, 261, width - 72, formula, "teal");
}

function trace({ s }) {
    let balance = 0;
    if (s.length > 50 || /[^()]/.test(s) || [...s].some(c => (balance += c === "(" ? 1 : -1) < 0) || balance)
        throw Error("Enter up to 50 balanced parentheses.");
    const show = playback();
    function rec(left, right) {
        if (left >= right) return 0;
        const frame = (end, formula) => () => ({ metric: "[" + left + ", " + right + "]", s, left, right, end, formula });
        if (left + 1 === right) {
            show("PAIR", "An empty pair scores one.", frame(right, "() = 1"));
            return 1;
        }
        let count = 1;
        for (let i = left + 1; i <= right; ++i) {
            count += s[i] === ")" ? -1 : 1;
            if (count) continue;
            const pair = i === left + 1;
            show("SPLIT", "Gold brackets match. Blue marks the suffix.", frame(i, pair ? "1 + suffix" : "2 × inside + suffix"));
            const inner = pair ? 0 : rec(left + 1, i - 1);
            const tail = rec(i + 1, right);
            const value = (pair ? 1 : 2 * inner) + tail;
            show("COMBINE", "Return the score for this interval.", frame(i, (pair ? "1" : "2 × " + inner) + " + " + tail + " = " + value));
            return value;
        }
        return 0;
    }
    const score = rec(0, s.length - 1);
    return show("COMPLETE", "Total score · " + score, () => ({
        metric: "Score " + score, s, left: -1, right: s.length, end: s.length, formula: "All intervals resolved"
    }), score);
}

export default {
    id: 856, title, stageOnly: true,
    subtitle: "Pair the first opening bracket, score its interior, then add the remaining suffix.",
    fields: [
        { key: "s", type: "text", label: "Balanced parentheses" }
    ],
    presets: [
        { name: "Nested", input: {"s":"((()))"} },
        { name: "Adjacent", input: {"s":"()()()"} },
        { name: "Mixed", input: {"s":"(()(()))()"} }
    ],
    randomInput() {
        let s = "()";
        for (let i = 0; i < 5; ++i) s = roll(2) ? "(" + s + ")" : s + "()";
        return { s };
    },
    code: `class Solution {
public:
    int rec(string &s, int left, int right)
    {
        if (left >= right)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (left + 1 == right)
            return 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        int c = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = left + 1; i <= right; ++i)
        {
            if (s[i] == ')')
            {
                if (-- c == 0)
                {
                    if (i == left + 1)
                        return 1 + rec(s, i + 1, right);
                    else
                        return 2 * rec(s, left + 1, i - 1) + rec(s, i + 1, right);
                }
            }
            else
            {
                ++ c;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return 0;
    }
\x20\x20\x20\x20
    int scoreOfParentheses(string s) {
        return rec(s, 0, s.size() - 1);
    }
};`.split("\n"),
    trace
};
