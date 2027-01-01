import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1047. Remove All Adjacent Duplicates In String";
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
    const show = playback(), ret = Array(s.length);
    let i = -1, j = 0;
    while (j < s.length) {
        const push = i === -1 || ret[i] !== s[j];
        if (push) ret[++i] = s[j];
        else i--;
        show(push ? "PUSH" : "POP", push ? "Write " + s[j] + " at index " + i + "." : "Remove the pair " + s[j] + s[j] + ".", () => {
            const start = Math.max(0, Math.min(j - 4, s.length - 10));
            const input = [...s.slice(start, start + 10)];
            const top = ret.slice(Math.max(0, i - 9), i + 1);
            return [
                ["Input", input, input.map((_, t) => t + start === j ? "brass" : "neutral")],
                ["Indices", ["j = " + j, "i = " + i], ["brass", "teal"]],
                ["Stack", top, top.map((_, t) => t === top.length - 1 ? "teal" : "neutral")]
            ];
        });
        j++;
    }
    const result = ret.slice(0, i + 1).join("");
    return show("COMPLETE", "Keep the first " + (i + 1) + " buffer characters.", () => [
        ["Input", [s]], ["Output", [result || '""'], ["emerald"]]
    ], result);
}

export default {
    id: 1047, title, stageOnly: true,
    subtitle: "Keep a write index at the stack top. Matching letters remove the top pair.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"abbaca"}
    ],
    presets: [
        {"name":"Cascade","input":{"s":"abbaca"}},
        {"name":"All removed","input":{"s":"abccba"}},
        {"name":"No pair","input":{"s":"abcde"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    string removeDuplicates(string s) {
        string ret(s.length(), 0);
        int i = -1;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j < s.length())
        {
            if (i == -1 || ret[i] != s[j])
                ret[++ i] = s[j];
            else\x20
                -- i;

            ++ j;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret.substr(0, i + 1);
    }
};`.split("\n"),
    trace
};
