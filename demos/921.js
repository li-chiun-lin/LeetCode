import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "921. Minimum Add to Make Parentheses Valid";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function strip(label, data, focus, color, limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ s }) {
    if (!/^[()]+$/.test(s)) throw Error("Use only parentheses.");
    const show = playback();
    let sta = 0, cnt = 0, i = 0;
    const build = () => [
        strip("s", s, i, k => k === i ? "brass" : k < i ? "teal" : "neutral"),
        ["Balance", ["open " + sta, "inserted ( × " + cnt], ["teal", "crimson"]],
        ["Moves", [cnt + " + " + sta + " = " + (cnt + sta)], ["emerald"]]
    ];
    for (; i < s.length; i++) {
        if (s[i] === "(") {
            sta++;
            show("OPEN", "Keep this opener for a later match.", build);
        } else if (--sta < 0) {
            cnt++;
            sta = 0;
            show("INSERT", "No opener available. Insert ( before this closer.", build);
        } else show("PAIR", "Use one unmatched opener.", build);
    }
    return show("COMPLETE", "Add " + sta + " closers for a total of " + (cnt + sta) + " moves.", build, cnt + sta);
}

export default {
    id: 921, title, stageOnly: true,
    subtitle: "Count missing openers as you scan, then close the remaining open pairs.",
    fields: [
        {"key":"s","type":"text","label":"Parentheses","placeholder":"))()(("}
    ],
    presets: [
        {"name":"Both ends","input":{"s":"))()(("}},
        {"name":"Balanced","input":{"s":"(())()"}},
        {"name":"Open only","input":{"s":"((("}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "()"[roll(2)]).join("") };
    },
    code: `class Solution {
public:
    int minAddToMakeValid(string s) {
        int sta = 0;
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : s)
        {
            if (c == '(')
                ++ sta;
            else
            {
                if (-- sta < 0)
                {
                    ++ cnt;
                    sta = 0;
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt + sta;
    }
};`.split("\n"),
    trace
};
