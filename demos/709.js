import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "709. To Lower Case";
const roll = n => Math.floor(Math.random() * n);

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, width, mid, pill }, { before, after, start, index, library }) {
    pill(mid, 104, 310, library ? "isalpha → tolower" : "A … Z  ·  subtract −32", "indigo");
    const pitch = Math.min(82, (width - 52) / Math.max(1, before.length));
    before.forEach((ch, i) => {
        const x = mid + (i - (before.length - 1) / 2) * pitch;
        const active = i + start === index;
        pill(x, 164, pitch - 5, ch === " " ? "␣" : ch, active ? "brass" : "neutral", 44);
        drawArrowSegment(svg, [x, 192], [x, 226], active ? TONES.brass.fg : TONES.neutral.border);
        pill(x, 254, pitch - 5, after[i] === " " ? "␣" : after[i], after[i] !== ch ? "teal" : "neutral", 44);
    });
    pill(mid, 318, 270, index < 0 ? "All characters visited" : "Index " + index, "indigo");
}

function trace({ s }, library) {
    const chars = [...s], original = [...chars];
    const diff = "A".charCodeAt(0) - "a".charCodeAt(0);
    let index = -1;
    const show = playback(() => {
        const start = Math.max(0, Math.min(chars.length - 8, index - 3));
        return { before: original.slice(start, start + 8), after: chars.slice(start, start + 8), start, index, library };
    });
    for (const ch of chars) {
        ++index;
        if (library) {
            if (/[a-zA-Z]/.test(ch)) chars[index] = ch.toLowerCase();
        } else if (ch >= "A" && ch <= "Z") {
            chars[index] = String.fromCharCode(ch.charCodeAt(0) - diff);
        }
        show(chars[index] === ch ? "KEEP" : "CONVERT", "Character code " + ch.charCodeAt(0) + " → " + chars[index].charCodeAt(0));
    }
    index = -1;
    const result = chars.join("");
    return show("COMPLETE", "Return " + (result.length > 34 ? result.slice(0, 33) + "…" : result), result);
}

export default {
    id: 709, title, stageOnly: true,
    subtitle: "Compare ASCII arithmetic with a character-by-character library conversion.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"Hello"}
    ],
    presets: [
        {"name":"Mixed case","input":{"s":"Hello"}},
        {"name":"Symbols","input":{"s":"A-Z 42!"}},
        {"name":"Lowercase","input":{"s":"here"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "AbZ0!xyQ"[roll(8)]).join("") };
    },
    approaches: [{
        name: "C++ · ASCII offset",
        code: `class Solution {
public:
    string toLowerCase(string s) {
        int diff = 'A' - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s.length(); ++i)
            if (s[i] >= 'A' && s[i] <= 'Z')
                s[i] -= diff;
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · isalpha and tolower",
        code: `class Solution {
public:
    string toLowerCase(string s) {
        for (char& c : s)
            if (isalpha(c))
                c = tolower(c);
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
