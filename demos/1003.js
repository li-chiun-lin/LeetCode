import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1003. Check If Word Is Valid After Substitutions";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

function trace({ s }) {
    if (!/^[abc]*$/.test(s)) throw Error("Use only a, b and c.");
    const show = playback(), stack = [];
    let i = 0;
    function build() {
        const start = Math.max(0, Math.min(i - 4, s.length - 10));
        const input = [...s.slice(start, start + 10)], tail = stack.slice(-10);
        return [
            ["From " + start, input, input.map((_, j) => start + j === i ? "brass" : start + j < i ? "indigo" : "neutral")],
            [stack.length > 10 ? "Top 10" : "Stack", tail, tail.map((_, j) => j >= tail.length - 2 ? "teal" : "neutral")],
            ["Depth", [stack.length]]
        ];
    }
    for (; i < s.length; i++) {
        if (s[i] !== "c") {
            stack.push(s[i]);
            show("PUSH", "Push “" + s[i] + "” onto the right end.", build);
        } else {
            if (stack.at(-1) !== "b" || stack.at(-2) !== "a")
                return show("INVALID", "No matching ab for this c. Return false.", build, false);
            stack.pop();
            stack.pop();
            show("POP TWICE", "Remove the matching ab for this c.", build);
        }
    }
    return show("COMPLETE", stack.length ? "Unmatched letters remain. Return false." : "Empty stack. Return true.", build, !stack.length);
}

export default {
    id: 1003, title, stageOnly: true,
    subtitle: "Push a and b. Each c must remove an ab from the top of the stack.",
    fields: [
        { key: "s", type: "text", label: "String over a, b, c", placeholder: "aabcbc" }
    ],
    presets: [
        { name: "Nested", input: { s: "aabcbc" } },
        { name: "Wrong order", input: { s: "abccba" } },
        { name: "Leftover", input: { s: "abcab" } },
        { name: "Two groups", input: { s: "abcabc" } }
    ],
    randomInput() {
        let s = "abc";
        for (let i = 0; i < 3; i++) {
            const j = roll(s.length + 1);
            s = s.slice(0, j) + "abc" + s.slice(j);
        }
        return { s: roll(2) ? s : s.slice(0, -1) + "a" };
    },
    code: `class Solution {
public:
    bool isValid(string s) {
        string sta = "";

        for (char c : s)
        {
            if (c == 'c')
            {
                if (sta.size() < 2 || sta.back() != 'b' || sta[sta.size() - 2] != 'a')
                    return false;

                sta.pop_back();
                sta.pop_back();
            }
            else
                sta.push_back(c);
        }

        return sta.empty();
    }
};`.split("\n"),
    trace
};
