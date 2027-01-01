import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1037. Valid Boomerang";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

const edges = [[0,1],[1,2],[0,2]];
function plot(svg, width, { p, slopes }) {
    const xs = p.map(a => a[0]), ys = p.map(a => a[1]);
    const mid = a => (Math.min(...a) + Math.max(...a))/2;
    const unit = 150 / Math.max(1, Math.max(...xs)-Math.min(...xs), Math.max(...ys)-Math.min(...ys));
    const pts = p.map(([x,y]) => [width*.32 + (x-mid(xs))*unit, 173 - (y-mid(ys))*unit]);
    slopes.forEach((s,i) => {
        const [a,b] = edges[i], [x1,y1] = pts[a], [x2,y2] = pts[b];
        const tone = ["brass","teal","indigo"][i];
        svg.appendChild(svgEl("line", { x1,y1,x2,y2, stroke: TONES[tone].border, "stroke-width": 3 }));
        pill(svg, width*.74, 119+i*54, 157, "ABC"[a]+"ABC"[b]+"  "+(s[0] === 2147483647 ? "vertical" : "(" + s + ")"), tone);
    });
    pts.forEach(([x,y],i) => {
        const ids = pts.map(([u,v],j) => x === u && y === v ? "ABC"[j] : "").join("");
        if (ids[0] === "ABC"[i]) pill(svg,x,y,42,ids);
    });
}

function slope([x,y], [u,v]) {
    let dx = x-u, dy = y-v;
    if (!dy) return [0,0];
    if (!dx) return [2147483647,2147483647];
    if (dx < 0) { dx = -dx; dy = -dy; }
    let a = dx, b = Math.abs(dy);
    while (b) [a,b] = [b,a%b];
    return [dx/a,dy/a];
}

function trace({ points }) {
    const p = JSON.parse(points), show = playback(), slopes = [];
    if (!Array.isArray(p) || p.length !== 3 || !p.every(v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger)))
        throw Error("Enter three integer coordinate pairs.");
    const build = () => ({ p, slopes });
    for (const [a,b] of edges) {
        const s = slope(p[a],p[b]);
        slopes.push(s);
        show("NORMALIZE", !s[0] ? "Zero rise maps to (0,0)." : s[0] === 2147483647 ?
            "Vertical line · use the INT_MAX pair." : "Make dx positive and divide by the GCD.", "ABC"[a]+" → "+"ABC"[b], build);
    }
    const ok = new Set(slopes.map(String)).size === 3;
    return show("COMPLETE", ok ? "Three distinct slopes form a boomerang." : "At least two slope pairs agree.", String(ok), build, ok);
}

export default {
    id: 1037, title, stageOnly: true,
    subtitle: "Normalize all three directions and compare their slope pairs.",
    fields: [
        {"key":"points","type":"text","label":"Three points (JSON)","placeholder":"[[1,1],[2,3],[3,2]]"}
    ],
    presets: [
        {"name":"Turn","input":{"points":"[[1,1],[2,3],[3,2]]"}},
        {"name":"Straight","input":{"points":"[[0,0],[2,2],[4,4]]"}},
        {"name":"Vertical","input":{"points":"[[1,1],[1,5],[4,1]]"}},
        {"name":"Repeated","input":{"points":"[[0,1],[2,3],[0,1]]"}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 3 }, () => [roll(9),roll(9)])) };
    },
    code: `class Solution {
public:
    pair<int, int> slop(int x1, int y1, int x2, int y2)
    {
        int dx = x1 - x2;
        int dy = y1 - y2;

        if (dy == 0)
            return {0, 0};

        if (dx == 0)
            return {INT_MAX, INT_MAX};

        if (dx < 0)
        {
            dx = -dx;
            dy = -dy;
        }

        int g = gcd(dx, dy);

        return {dx / g, dy / g};
    }

    bool isBoomerang(vector<vector<int>>& p) {
        auto s01 = slop(p[0][0], p[0][1], p[1][0], p[1][1]);
        auto s12 = slop(p[1][0], p[1][1], p[2][0], p[2][1]);
        auto s02 = slop(p[0][0], p[0][1], p[2][0], p[2][1]);

        if (s01 == s12 || s12 == s02 || s01 == s02)
            return false;

        return true;
    }
};`.split("\n"),
    trace
};
