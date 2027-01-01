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
                drawAtelierHeader(svg, { width, title: mobile ? "598 · Overlap" : "598. Range Addition II",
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
    return {
        show, finish,
        get full() {
            if (steps.length >= 100) truncated = true;
            return truncated;
        }
    };
}

export default {
    id: 598,
    title: "598. Range Addition II",
    subtitle: "Track the minimum height and width shared by all top-left rectangles.",
    stageOnly: true,
    fields: [
        {"key":"m","type":"number","label":"Rows","placeholder":"6"},
        {"key":"n","type":"number","label":"Columns","placeholder":"7"},
        {"key":"ops","type":"text","label":"Operations · JSON","placeholder":"[[5,3],[2,6],[4,4]]"}
    ],
    presets: [
        {"name":"Crossing","input":{"m":6,"n":7,"ops":"[[5,3],[2,6],[4,4]]"}},
        {"name":"Nested","input":{"m":3,"n":3,"ops":"[[2,2],[3,3]]"}},
        {"name":"Untouched","input":{"m":4,"n":5,"ops":"[]"}},
        {"name":"Corner","input":{"m":8,"n":8,"ops":"[[8,1],[1,8]]"}}
    ],
    randomInput() {
        const m = 3 + roll(7), n = 3 + roll(7);
        return { m, n, ops: JSON.stringify(Array.from({ length: 4 }, () => [1 + roll(m), 1 + roll(n)])) };
    },
    code: `class Solution {
public:
    int maxCount(int m, int n, vector<vector<int>>& ops) {
        int h = m;
        int w = n;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &o : ops)
        {
            h = min(h, o[0]);
            w = min(w, o[1]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return h * w;
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const { m, n } = input, ops = JSON.parse(input.ops);
        if (![m,n].every(v => Number.isInteger(v) && v > 0) || !Array.isArray(ops) ||
            !ops.every(o => Array.isArray(o) && o.length === 2 &&
                o.every((v,i) => Number.isInteger(v) && v >= 1 && v <= [m,n][i])))
            throw Error("Use positive dimensions and rectangles within the grid.");
        let h = m, w = n;
        function scene(oldH, oldW, op) {
            const rows = h, cols = w;
            return ({ mid, pill, shape }) => {
                const dx = 314 / n, dy = 204 / m, x = mid - 157, y = 132;
                const rect = (a,b,color,opacity) => shape("rect", { x, y, width: b*dx, height: a*dy,
                    fill: color, "fill-opacity": opacity, stroke: color, "stroke-width": 2 });
                pill(mid, 101, 335, "Overlap   " + rows + " × " + cols + " = " + rows*cols, "emerald");
                rect(m,n,PALETTE.borderStrong,0.18);
                rect(oldH,oldW,PALETTE.indigo,0.25);
                if (op) rect(...op,PALETTE.brass,0.28);
                rect(rows,cols,PALETTE.emerald,0.65);
                for (let i = 1; i < m && dy >= 7; i++)
                    shape("line", { x1:x, x2:x+314, y1:y+i*dy, y2:y+i*dy, stroke:PALETTE.border });
                for (let i = 1; i < n && dx >= 7; i++)
                    shape("line", { x1:x+i*dx, x2:x+i*dx, y1:y, y2:y+204, stroke:PALETTE.border });
            };
        }
        player.show("START", "All cells start tied at zero.", scene(h,w));
        for (const op of ops) {
            const oldH = h, oldW = w;
            h = Math.min(h, op[0]);
            w = Math.min(w, op[1]);
            if (!player.full) player.show("INTERSECT", "Gold adds " + op.join(" × ") + ". Green keeps the overlap.", scene(oldH,oldW,op));
        }
        return player.finish(h*w, "Return " + h*w + " cells at the maximum.", scene(h,w));
    }
};
