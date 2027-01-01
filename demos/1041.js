import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1041. Robot Bounded In Circle";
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

function trace({ ins }) {
    if (!/^[GLR]+$/.test(ins)) throw Error("Use G, L and R.");
    const show = playback(), dx = [0, 1, 0, -1], dy = [1, 0, -1, 0];
    let x = 0, y = 0, d = 0, i = 0;
    const build = () => {
        const start = Math.max(0, Math.min(i - 9, ins.length - 10));
        const commands = [...ins.slice(start, start + 10)];
        return [
            ["Program", commands, commands.map((_, j) => j + start === i ? "brass" : j + start < i ? "teal" : "neutral")],
            ["Position", ["x = " + x, "y = " + y], ["teal", "teal"]],
            ["Facing", ["↑ N", "→ E", "↓ S", "← W"], dx.map((_, j) => j === d ? "brass" : "neutral")]
        ];
    };
    for (; i < ins.length; i++) {
        const c = ins[i];
        if (c === "L") d = (d + 3) % 4;
        else if (c === "R") d = (d + 1) % 4;
        else {
            x += dx[d];
            y += dy[d];
        }
        show("STEP " + (i + 1), c === "G" ? "Advance one unit." : c === "L" ? "Turn left." : "Turn right.", build);
    }
    const home = x === 0 && y === 0;
    return show("COMPLETE", home ? "Back at the origin · bounded." : d ? "Heading changed · bounded." :
        "Still facing north away from home · unbounded.", build, home || d !== 0);
}

export default {
    id: 1041, title, stageOnly: true,
    subtitle: "Trace one pass. A turn in the final heading makes successive displacements cancel.",
    fields: [
        {"key":"ins","type":"text","label":"Instructions (G, L, R)","placeholder":"GGLLGG"}
    ],
    presets: [
        {"name":"Return home","input":{"ins":"GGLLGG"}},
        {"name":"Drift north","input":{"ins":"GG"}},
        {"name":"Quarter turn","input":{"ins":"GL"}},
        {"name":"Zigzag","input":{"ins":"GRGLLG"}}
    ],
    randomInput() {
        return { ins: Array.from({ length: 9 }, () => "GGGLR"[roll(5)]).join("") };
    },
    code: `class Solution {
public:
    bool isRobotBounded(string ins) {
        int dx[4] = {0, 1, 0, -1};
        int dy[4] = {1, 0, -1, 0};
\x20\x20\x20\x20\x20\x20\x20\x20
        int x = 0;
        int y = 0;
        int d = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char i : ins)
        {
            if (i == 'L')
                d = (d - 1 + 4) % 4;
            else if (i == 'R')
                d = (d + 1) % 4;
            else
            {
                x += dx[d];
                y += dy[d];
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return (x == 0 && y == 0) || d != 0;
    }
};`.split("\n"),
    trace
};
