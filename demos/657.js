import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "657. Robot Return to Origin", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Coordinate trail", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint(svg, width);
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 657,
    title: "657. Robot Return to Origin",
    subtitle: "Track horizontal and vertical displacement. Up decreases y.",
    stageOnly: true,
    fields: [
        {"key":"moves","type":"text","label":"Moves (U D L R)","placeholder":"UURRDDLL"}
    ],
    presets: [
        {"name":"Closed loop","input":{"moves":"UURRDDLL"}},
        {"name":"Drift","input":{"moves":"LLURD"}},
        {"name":"Retrace","input":{"moves":"UD"}},
        {"name":"Crossing","input":{"moves":"RULDDLU"}}
    ],
    randomInput() {
        return { moves: Array.from({ length: 10 }, () => "UDLR"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    bool judgeCircle(string moves) {
        int x = 0;
        int y = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char m : moves)
        {
            if (m == 'U')
                -- y;
            else if (m == 'D')
                ++ y;
            else if (m == 'L')
                -- x;
            else if (m == 'R')
                ++ x;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return x == 0 && y == 0;
    }
};`.split("\n"),
    trace({ moves }) {
        const player = playback();
        const { show, finish } = player;
        let x = 0, y = 0;
        const path = [[0, 0]];
        function frame(phase, note) {
            const points = path.slice();
            show(phase, note, "x = " + x + "     y = " + y, (svg, width) => {
                const radius = points.reduce((r, [a, b]) => Math.max(r, Math.abs(a), Math.abs(b)), 3);
                const unit = 126 / radius;
                const px = a => width / 2 + a * unit;
                const py = b => 254 + b * unit;
                for (let i = -6; i <= 6; i++) {
                    const d = i * Math.ceil(radius / 6);
                    if (Math.abs(d) > radius) continue;
                    svg.appendChild(svgEl("path", {
                        d: "M" + px(d) + " 128v252 M" + px(-radius) + " " + py(d) + "h252",
                        stroke: i ? PALETTE.border : PALETTE.indigo
                    }));
                }
                svg.appendChild(svgEl("polyline", {
                    points: points.map(([a,b]) => px(a) + "," + py(b)).join(" "),
                    fill: "none", stroke: PALETTE.teal, "stroke-width": 4
                }));
                svg.appendChild(svgEl("circle", { cx: px(0), cy: py(0), r: 13, fill: "none", stroke: PALETTE.indigo }));
                const [a, b] = points.at(-1);
                svg.appendChild(svgEl("circle", { cx: px(a), cy: py(b), r: 8, fill: PALETTE.brassBright }));
            });
        }
        frame("START", "Begin at the ring marking (0, 0).");
        for (const m of moves) {
            if (m === "U") --y;
            else if (m === "D") ++y;
            else if (m === "L") --x;
            else if (m === "R") ++x;
            path.push([x, y]);
            if (!player.capped)
                frame("MOVE", "Step " + (path.length - 1) + " of " + moves.length + "  ·  " + m);
        }
        const result = x === 0 && y === 0;
        frame("COMPLETE", result ? "Back at the origin." : "The endpoint misses the origin.");
        return finish(result);
    }
};
