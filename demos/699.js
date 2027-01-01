import { TONES, svgEl, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "699. Falling Squares";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 240;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "699 · Landing heights", {...TONES.indigo, fontSize: 15});
                plot(svg, width, state);
                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}

function plot(svg, width, {vec, pending, focus}) {
    const blocks = pending ? [...vec, pending] : vec;
    if (!blocks.length) return;
    const min = Math.min(...blocks.map(b => b[0]));
    const max = Math.max(...blocks.map(b => b[1])) + 1;
    const peak = Math.max(...blocks.map(b => b[2]));
    const unit = Math.min((width-60)/(max-min), 200/peak);
    const origin = (width - (max-min)*unit)/2;
    svg.appendChild(svgEl("line", {x1: 18, x2: width-18, y1: 280, y2: 280, stroke: TONES.neutral.fg}));
    blocks.forEach(([a,b,top],i) => {
        const ghost = i === vec.length;
        const tone = ghost ? TONES.indigo : i === focus ? TONES.brass : TONES.teal;
        const x = origin + (a-min)*unit, y = 280-top*unit, size = (b-a+1)*unit;
        svg.appendChild(svgEl("rect", {x,y,width:size,height:size,fill:tone.fill,stroke:tone.border,
            "stroke-width":2, "fill-opacity":ghost ? .35 : 1, "stroke-dasharray":ghost ? "5 4" : null}));
        if (size > 28) drawPill(svg,x+size/2,y+size/2,Math.min(size-4,80),24,top,{...tone,fontSize:14});
    });
    for (const [x,v,anchor] of [[origin,min,"end"],[width-origin,max,"start"]])
        svg.appendChild(svgEl("text", {x,y:300,"text-anchor":anchor,fill:TONES.neutral.fg,"font-size":13},v));
}


function trace({positions}) {
    const drops = JSON.parse(positions);
    if (!Array.isArray(drops) || !drops.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) && p[1] >= 1))
        throw Error("Use [left, side] pairs with positive sides.");
    const show = playback(), vec = [], ret = [];
    let h = 0, pending = null, focus = -1;
    const build = () => ({vec, pending, focus, rows: [
        ["Heights", ret.slice(-12), ret.slice(-12).map(v => v === h ? "emerald" : ""), 78],
        ["Peak", [h], ["brass"], 108]
    ]});
    for (const [left,side] of drops) {
        const right = left + side - 1;
        let base = 0;
        pending = [left,right,side];
        focus = -1;
        show("DROP", "Check interval [" + left + ", " + right + "].", build);
        for (const [j,[a,b,top]] of vec.entries()) {
            focus = j;
            const overlap = a <= right && left <= b;
            if (overlap) base = Math.max(base, top);
            pending[2] = base + side;
            show("CHECK", (overlap ? "Overlap" : "Disjoint") + " · support height " + base, build);
        }
        vec.push([left,right,base+side]);
        pending = null;
        focus = vec.length - 1;
        h = Math.max(h, base+side);
        ret.push(h);
        show("LAND", "Top = " + base + " + " + side + " = " + (base+side), build);
    }
    return show("COMPLETE", "Tallest stack · " + h, build, ret);
}

export default {
    id: 699,
    title,
    subtitle: "Scan earlier inclusive intervals for the highest support, then record the running maximum.",
    stageOnly: true,
    fields: [
        {"key":"positions","type":"text","label":"Left and side pairs (JSON)","placeholder":"[[1,2],[2,3],[6,1]]"}
    ],
    presets: [
        {"name":"Bridge","input":{"positions":"[[1,2],[2,3],[6,1]]"}},
        {"name":"Touching edges","input":{"positions":"[[1,2],[3,2]]"}},
        {"name":"Tower","input":{"positions":"[[2,4],[2,2],[3,1],[1,5]]"}},
        {"name":"Single","input":{"positions":"[[1,1]]"}}
    ],
    randomInput() {
        return {positions: JSON.stringify(Array.from({length: 6}, () => [1 + roll(12), 1 + roll(4)]))};
    },
    code: `class Solution {
public:
    vector<int> fallingSquares(vector<vector<int>>& positions) {
        vector<tuple<int, int, int>> vec;
        vector<int> ret;

        int h = 0;

        for (int i = 0; i < positions.size(); ++i)
        {
            int si = positions[i][0];
            int hi = positions[i][1];
            int ei = si + hi - 1;

            int prv = 0;

            for (auto [sj, ej, hj] : vec)
                if (sj <= ei && si <= ej)
                    prv = max(prv, hj);

            vec.push_back({si, ei, hi + prv});
            h = max(h, hi + prv);
            ret.push_back(h);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
