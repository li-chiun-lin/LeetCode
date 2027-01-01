import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "789. Escape The Ghosts";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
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

function trace({ ghosts, target }) {
    const points = typeof ghosts === "string" ? JSON.parse(ghosts) : ghosts;
    const [x, y] = target, player = Math.abs(x) + Math.abs(y);
    let nearest = 2147483647;
    const show = playback();
    const rows = ghost => [
        ["Target", [x, y], ["indigo", "indigo"]],
        ...(ghost ? [["Ghost", ghost, ["brass", "brass"]]] : []),
        ["Your steps", [player], ["teal"]],
        ["Closest", [nearest], [nearest <= player ? "crimson" : "brass"]]
    ];
    for (const ghost of points) {
        const dx = Math.abs(ghost[0] - x), dy = Math.abs(ghost[1] - y);
        nearest = Math.min(nearest, dx + dy);
        show("DISTANCE", "Ghost travel time = " + dx + " + " + dy + " = " + (dx + dy), () => rows(ghost));
    }
    const ok = player < nearest;
    return show(ok ? "ESCAPE" : "CAUGHT", ok ? "You arrive strictly before every ghost."
        : "A ghost can arrive first or tie.", () => rows(), ok);
}

export default {
    id: 789, title, stageOnly: true,
    subtitle: "Compare Manhattan distances to the target. A tie lets a ghost catch you.",
    fields: [
        {"key":"ghosts","type":"text","label":"Ghost coordinates (JSON)","placeholder":"[[1,0],[0,3]]"},
        {"key":"target","type":"array","label":"Target x, y","placeholder":"0,1"}
    ],
    presets: [
        {"name":"Escape","input":{"ghosts":"[[1,0],[0,3]]","target":[0,1]}},
        {"name":"Tie","input":{"ghosts":"[[2,0]]","target":[1,0]}},
        {"name":"Intercept","input":{"ghosts":"[[1,0],[4,2]]","target":[2,0]}}
    ],
    randomInput() {
        const point = () => [roll(11) - 5, roll(11) - 5];
        return { ghosts: JSON.stringify([point(), point(), point()]), target: point() };
    },
    code: `class Solution {
public:
    bool escapeGhosts(vector<vector<int>>& ghosts, vector<int>& target) {
        int gst = INT_MAX;

        for (auto& g : ghosts)
            gst = min(gst, abs(g[0] - target[0]) + abs(g[1] - target[1]));

        return abs(target[0]) + abs(target[1]) < gst;
    }
};`.split("\n"),
    trace
};
