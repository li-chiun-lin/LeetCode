import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "806. Number of Lines To Write String";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

function trace({ widths, s }) {
    if (widths.length !== 26 || !widths.every(v => Number.isInteger(v) && v >= 2 && v <= 10) || !/^[a-z]+$/.test(s))
        throw Error("Enter 26 widths from 2 to 10 and a lowercase string.");
    const show = playback(), lines = [""];
    let line = 0, wid = 0;
    function rows() {
        const first = Math.max(0, line - 2);
        return [
            ...lines.slice(first).map((text, i) => ["Line " + (first + i + 1), [text],
                [first + i === line ? "brass" : "neutral"]]),
            ["Pixels", [wid + " used", (100 - wid) + " free"], ["teal", "indigo"]],
            ["Output", [line + 1, wid], ["emerald", "emerald"]]
        ];
    }
    for (const c of s) {
        const w = widths[c.charCodeAt(0) - 97];
        wid += w;
        const wrap = wid > 100;
        if (wrap) {
            line++;
            wid = w;
            lines.push("");
        }
        lines[line] += c;
        show(wrap ? "WRAP" : "WRITE", c + " · " + w + " px" + (wrap ? " starts a new line." : " fits on this line."), rows);
    }
    return show("COMPLETE", "Lines · " + (line + 1) + "   Last width · " + wid + " px", rows, [line + 1, wid]);
}

export default {
    id: 806, title, stageOnly: true,
    subtitle: "Accumulate glyph widths and wrap only when the next letter takes the line past 100 pixels.",
    fields: [
        { key: "widths", type: "array", label: "Letter widths (a–z)", placeholder: "10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10" },
        { key: "s", type: "text", label: "Lowercase string", placeholder: "abcdefghijklmnopqrstuvwxyz" }
    ],
    presets: [
        { name: "Three lines", input: {"widths":[10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10],"s":"abcdefghijklmnopqrstuvwxyz"} },
        { name: "Exact fit", input: {"widths":[10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10],"s":"abcdefghij"} },
        { name: "Narrow a", input: {"widths":[4,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10],"s":"bbbcccdddaaa"} }
    ],
    randomInput() {
        const widths = Array.from({ length: 26 }, () => 2 + roll(9));
        return { widths, s: Array.from({ length: 22 }, () => String.fromCharCode(97 + roll(26))).join("") };
    },
    code: `class Solution {
public:
    vector<int> numberOfLines(vector<int>& widths, string s) {
        int line = 0;
        int wid = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : s)
        {
            int w = widths[c - 'a'];
            wid += w;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (wid > 100)
            {
                ++ line;
                wid = w;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return {line + 1, wid};
    }
};`.split("\n"),
    trace
};
