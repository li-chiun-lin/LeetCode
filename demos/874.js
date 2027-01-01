import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "874. Walking Robot Simulation";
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
        const { grid, rows } = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 382 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                grid.forEach((mark, i) => {
                    const x = width / 2 + (i % 11 - 5) * 30, y = 178 + (Math.floor(i / 11) - 3) * 30;
                    const tone = i === 38 ? TONES.brass : mark === "×" ? TONES.crimson : mark ? TONES.teal : TONES.neutral;
                    drawCard(svg, x - 14, y - 14, 28, 28, tone.border, 1, tone.fill, 5);
                    if (mark) svg.appendChild(svgEl("text", { x, y: y + 6, fill: tone.fg, "font-size": 19, "text-anchor": "middle" }, mark));
                });
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 327 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ commands, obstacles }) {
    const blocked = new Set(JSON.parse(obstacles).map(point => point.join(",")));
    const show = playback(), dir = [0, 1, 0, -1, 0], trail = new Set(["0,0"]);
    let d = 0, x = 0, y = 0, best = 0;
    function build() {
        const grid = [];
        for (let j = y + 3; j >= y - 3; j--) {
            for (let i = x - 5; i <= x + 5; i++) {
                const key = i + "," + j;
                grid.push(i === x && j === y ? "↑→↓←"[d] : blocked.has(key) ? "×" : trail.has(key) ? "•" : "");
            }
        }
        return { grid, rows: [
            ["Position", [x, y, ["North", "East", "South", "West"][d]], ["teal", "teal", "brass"]],
            ["Peak d²", [best], ["emerald"]]
        ] };
    }
    show("START", "Gold marks the robot. Red marks obstacles.", build);
    for (const c of commands) {
        if (!Number.isInteger(c) || c < -2 || c > 9 || !c) throw Error("Use −2, −1 or 1 through 9.");
        if (c < 0) {
            d = (d + (c === -2 ? 3 : 1)) % 4;
            show("TURN", c === -2 ? "Turn left." : "Turn right.", build);
            continue;
        }
        for (let step = 1; step <= c; step++) {
            const nx = x + dir[d], ny = y + dir[d + 1];
            if (blocked.has(nx + "," + ny)) {
                show("BLOCKED", "Stop before (" + nx + ", " + ny + ").", build);
                break;
            }
            x = nx;
            y = ny;
            trail.add(x + "," + y);
            show("MOVE", "Advance " + step + " of " + c + ".", build);
        }
        best = Math.max(best, x * x + y * y);
        show("MEASURE", "Endpoint distance² · " + (x * x + y * y), build);
    }
    return show("COMPLETE", "Maximum squared distance · " + best, build, best);
}

export default {
    id: 874, title, stageOnly: true,
    subtitle: "Check one square at a time and record the farthest command endpoint.",
    fields: [
        {key: "commands", type: "array", label: "Commands (−2 left,  −1 right)", placeholder: "4, -1, 4, -2, 4"},
        {key: "obstacles", type: "text", label: "Obstacle coordinates (JSON)", placeholder: "[[2,4]]"}
    ],
    presets: [
        {name: "Detour", input: {commands: [4, -1, 4, -2, 4], obstacles: "[[2,4]]"}},
        {name: "Clear turn", input: {commands: [4, -1, 3], obstacles: "[]"}},
        {name: "Blocked west", input: {commands: [-2, 3, 2], obstacles: "[[-2,0]]"}}
    ],
    randomInput() {
        return { commands: [1 + roll(5), -1, 4, -2, 3], obstacles: JSON.stringify([[1 + roll(3), 1 + roll(5)]]) };
    },
    code: `class Solution {
public:
    int robotSim(vector<int>& commands, vector<vector<int>>& obstacles) {
        int dir[] = {0, 1, 0, -1, 0};
        int d = 0;
        int m = 0;
        int x = 0;
        int y = 0;

        map<pair<int, int>, bool> obs;
        for (auto o : obstacles)
            obs[{o[0], o[1]}] = true;

        for (int c : commands)
        {
            if (c == -2)
                d = (d + 3) % 4;
            else if (c == -1)
                d = (d + 1) % 4;
            else
            {
                while (-- c >= 0)
                {
                    if (obs[{x + dir[d], y + dir[d + 1]}])
                        break;

                    x += dir[d];
                    y += dir[d + 1];
                }

                m = max(m, x * x + y * y);
            }
        }

        return m;
    }
};`.split("\n"),
    trace
};
