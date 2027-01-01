import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "844. Backspace String Compare";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ s, t }) {
    if (![s, t].every(x => /^[a-z#]+$/.test(x))) throw Error("Use lowercase letters and #.");
    const show = playback(), a = [], b = [];
    const row = (label, stack) => [label, stack.slice(-8),
        stack.slice(-8).map((_, i, list) => i === list.length - 1 ? "brass" : "teal")];
    let unread = "";
    const build = () => ({ rows: [
        ["Next", [...unread.slice(0, 8)]], row("Stack s", a), row("Stack t", b),
        ["Sizes", [a.length, b.length], ["indigo", "indigo"]]
    ] });
    for (const [label, input, stack] of [["s", s, a], ["t", t, b]]) {
        for (let i = 0; i < input.length; ++i) {
            const c = input[i];
            unread = input.slice(i + 1);
            if (c === "#") {
                const removed = stack.length ? stack.pop() : null;
                show("BACKSPACE", label + (removed ? " · remove " + removed : " · already empty"), build);
            } else {
                stack.push(c);
                show("PUSH", label + " · type " + c, build);
            }
        }
    }
    if (a.length !== b.length) return show("COMPLETE", "Different sizes · false", build, false);
    while (a.length) {
        if (a.at(-1) !== b.at(-1)) return show("COMPLETE", "Different tops · false", build, false);
        show("COMPARE", "Both tops are " + a.at(-1) + ". Pop both.", build);
        a.pop();
        b.pop();
    }
    return show("COMPLETE", "Both stacks exhausted · true", build, true);
}

export default {
    id: 844, title, stageOnly: true,
    subtitle: "Type into two stacks, compare sizes, then pop matching tops.",
    fields: [
        {"key":"s","label":"First string","type":"text","placeholder":"ab#c"},
        {"key":"t","label":"Second string","type":"text","placeholder":"ad#c"}
    ],
    presets: [
        {"name":"Equal","input":{"s":"ab#c","t":"ad#c"}},
        {"name":"Empty stacks","input":{"s":"##a#","t":"b#"}},
        {"name":"Different tops","input":{"s":"a#c","t":"b"}},
        {"name":"Unequal sizes","input":{"s":"ab","t":"a"}}
    ],
    randomInput() {
        const type = () => Array.from({ length: 7 }, () => "abc##"[roll(5)]).join("");
        return { s: type(), t: type() };
    },
    code: `class Solution {
public:
    bool backspaceCompare(string s, string t) {
        stack<char> s1;
        stack<char> s2;

        for (char c : s)
        {
            if (c == '#')
            {
                if (s1.size())
                    s1.pop();
            }
            else
                s1.push(c);
        }

        for (char c : t)
        {
            if (c == '#')
            {
                if (s2.size())
                    s2.pop();
            }
            else
                s2.push(c);
        }

        if (s1.size() != s2.size())
            return false;

        while (s1.size())
        {
            if (s1.top() != s2.top())
                return false;

            s1.pop();
            s2.pop();
        }

        return true;
    }
};`.split("\n"),
    trace
};
