import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "593 · Square" : "593. Valid Square",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get full() { return steps.length >= 100; } };
}

export default {
    id: 593,
    title: "593. Valid Square",
    subtitle: "Sort by x then y. Compare squared side lengths before checking both diagonals.",
    stageOnly: true,
    fields: [
        {"key":"p1","type":"array","label":"Point 1","placeholder":"1,2"},
        {"key":"p2","type":"array","label":"Point 2","placeholder":"2,1"},
        {"key":"p3","type":"array","label":"Point 3","placeholder":"0,1"},
        {"key":"p4","type":"array","label":"Point 4","placeholder":"1,0"}
    ],
    presets: [
        {"name":"Rotated","input":{"p1":[1,2],"p2":[2,1],"p3":[0,1],"p4":[1,0]}},
        {"name":"Rectangle","input":{"p1":[0,0],"p2":[3,0],"p3":[0,1],"p4":[3,1]}},
        {"name":"Duplicate","input":{"p1":[0,0],"p2":[0,0],"p3":[1,1],"p4":[1,0]}},
        {"name":"Rhombus","input":{"p1":[0,0],"p2":[2,1],"p3":[4,0],"p4":[2,-1]}}
    ],
    randomInput() {
        const x = roll(9) - 4, y = roll(9) - 4, a = 1 + roll(4), b = roll(4);
        return { p1: [x, y], p2: [x+a, y+b], p3: [x-b, y+a], p4: [x+a-b, y+a+b+roll(2)] };
    },
    code: `class Solution {
    int dist(vector<int>& p, vector<int>& q)
    {
        return (p[0] - q[0]) * (p[0] - q[0])\x20
             + (p[1] - q[1]) * (p[1] - q[1]);
    }
\x20\x20\x20\x20
public:
    bool validSquare(vector<int>& p1, vector<int>& p2, vector<int>& p3, vector<int>& p4) {
        vector<vector<int>> p = {p1, p2, p3, p4};
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(p), end(p));
\x20\x20\x20\x20\x20\x20\x20\x20
        return dist(p[0], p[1]) != 0 &&\x20
               dist(p[0], p[1]) == dist(p[1], p[3]) &&\x20
               dist(p[1], p[3]) == dist(p[3], p[2]) &&\x20
               dist(p[3], p[2]) == dist(p[2], p[0]) &&\x20
               dist(p[0], p[3]) == dist(p[1], p[2]);
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const p = [input.p1, input.p2, input.p3, input.p4];
        if (!p.every(v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger)))
            throw Error("Each point needs two integer coordinates.");
        p.sort(([x,y], [u,v]) => x - u || y - v);
        const edges = [[0,1], [1,3], [3,2], [2,0], [0,3], [1,2]];
        const dist = ([i,j]) => (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2;
        const bounds = [0,1].map(i => p.map(v => v[i])).map(a => [Math.min(...a), Math.max(...a)]);
        const scale = 194 / Math.max(1, ...bounds.map(([lo, hi]) => hi - lo));
        function scene(active, ok = true) {
            return ({ mid, pill, shape }) => {
                const points = p.map(pair => pair.map((v, axis) => {
                    const [lo, hi] = bounds[axis];
                    return (axis ? 211 : mid) + (axis ? -1 : 1) * scale * (v - (lo + hi) / 2);
                }));
                for (let t = -110; t <= 110; t += 22) {
                    shape("line", { x1: mid+t, x2: mid+t, y1: 101, y2: 321, stroke: PALETTE.border });
                    shape("line", { y1: 211+t, y2: 211+t, x1: mid-110, x2: mid+110, stroke: PALETTE.border });
                }
                edges.forEach(([a,b], k) => {
                    const [x1,y1] = points[a], [x2,y2] = points[b];
                    const highlight = active.includes(k);
                    shape("line", { x1,y1,x2,y2, stroke: highlight ? ok ? PALETTE.brass : PALETTE.crimson : PALETTE.teal,
                        "stroke-width": highlight ? 4 : 2, "stroke-dasharray": k >= 4 ? "5 5" : null });
                });
                points.forEach(([x,y], i) => pill(x,y,32,i,"indigo",28));
                pill(mid, 349, 358, active.length ? active.map(k => edges[k].join("–") + "² = " + dist(edges[k])).join("   ") : "Sorted indices 0 → 3", ok ? "teal" : "crimson");
            };
        }
        player.show("SORT", "Order points by x, then by y.", scene([]));
        for (const pair of [[0], [0,1], [1,2], [2,3], [4,5]]) {
            const [a,b] = pair.map(i => dist(edges[i]));
            const ok = b === undefined ? a !== 0 : a === b;
            const note = b === undefined ? "Check that the first side is nonzero." :
                pair[0] === 4 ? "Compare the two diagonals." : "Compare consecutive sides.";
            player.show("CHECK", note, scene(pair, ok));
            if (!ok) return player.finish(false, b === undefined ? "False · zero side." : "False · unequal lengths.", scene(pair, false));
        }
        return player.finish(true, "True · equal sides and equal diagonals.", scene([4,5]));
    }
};
