import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, drawArrowSegment } from "../site/atelier_svg.js";

const title = "587. Erect the Fence";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Boundary walk", {...TONES.indigo, fontSize: 14});
                drawDiagram(svg, w, snapshot);
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function drawDiagram(svg,w,{points,path,fence,active}) {
    if (!points.length) return;
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const lo = Math.min(...xs), hi = Math.max(...xs), low = Math.min(...ys), high = Math.max(...ys);
    const scale = Math.min((w-100)/Math.max(1,hi-lo),264/Math.max(1,high-low));
    const xy = ([x,y]) => [w/2 + (x-(lo+hi)/2)*scale,232 - (y-(low+high)/2)*scale];
    for (let i = 0; i <= 6; i++) {
        const y = 100+i*44;
        svg.appendChild(svgEl("line",{x1:24,x2:w-24,y1:y,y2:y,stroke:TONES.neutral.border,opacity:.45}));
    }
    svg.appendChild(svgEl("polyline",{points:path.map(p => xy(p).join(",")).join(" "),
        fill:"none",stroke:TONES.teal.border,"stroke-width":3}));
    if (active && path.length) drawArrowSegment(svg,xy(path.at(-1)),xy(active),TONES.brass.border);
    const marked = new Set([...fence,...path]);
    for (const p of points) {
        const [cx,cy] = xy(p);
        const tone = p === active ? TONES.brass : marked.has(p) ? TONES.teal : TONES.neutral;
        svg.appendChild(svgEl("circle",{cx,cy,r:points.length > 50 ? 3 : 7,fill:tone.fg,stroke:tone.border}));
        if (scale >= 36 && points.length <= 20)
            drawPill(svg,cx,cy+20,46,19,String(p),{...tone,fontSize:11});
    }
}

function orientation(p,q,r) {
    return (q[1]-p[1])*(r[0]-q[0]) - (q[0]-p[0])*(r[1]-q[1]);
}

function between(p,i,q) {
    return i.every((v,k) => v >= Math.min(p[k],q[k]) && v <= Math.max(p[k],q[k]));
}

function solve({trees}, wrap) {
    const points = typeof trees === "string" ? JSON.parse(trees) : structuredClone(trees);
    check(Array.isArray(points) && points.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger)) && new Set(points.map(String)).size === points.length,
        "Enter unique integer coordinate pairs.");
    const show = playback(), n = points.length, path = [], fence = new Set();
    function frame(active) {
        return {points, path, fence, active, height: 338, rows: [
            ["Trail", path.slice(-4).map(String)], ["Points", [n]], [fence.size ? "Boundary" : "On trail", [fence.size || new Set(path).size]]
        ]};
    }
    if (wrap && n < 4)
        return show("COMPLETE","All points lie on the boundary.", () => ({
            ...frame(), path: points.length ? [...points,points[0]] : [], fence: new Set(points), rows: [["Boundary",[n]]]
        }),points);
    const order = (a,b) => a[0]-b[0] || a[1]-b[1];
    points.sort(order);
    if (wrap) {
        let p = 0;
        path.push(points[p]);
        do {
            let q = (p+1)%n;
            for (let i = 0; i < n; i++) {
                if (i !== p && i !== q && orientation(points[p],points[i],points[q]) < 0) {
                    q = i;
                    show("PIVOT","Replace the endpoint with (" + points[q] + ").", () => frame(points[q]));
                }
            }
            for (let i = 0; i < n; i++) {
                if (i !== p && i !== q && orientation(points[p],points[i],points[q]) === 0 &&
                    between(points[p],points[i],points[q])) fence.add(points[i]);
            }
            fence.add(points[q]);
            path.push(points[q]);
            show("EDGE","Keep this edge and points between its ends.", () => frame());
            p = q;
        } while (p !== 0);
    } else {
        function push(point,phase) {
            while (path.length >= 2 && orientation(path.at(-2),path.at(-1),point) > 0) {
                const removed = path.pop();
                show("POP","Positive turn. Remove (" + removed + ").", () => frame(point));
            }
            path.push(point);
            show(phase,"Append (" + point + ") to the chain.", () => frame());
        }
        for (const point of points) push(point,"FORWARD");
        path.pop();
        for (let i = n-1; i >= 0; i--) push(points[i],"REVERSE");
        for (const point of path) fence.add(point);
    }
    const result = [...fence].sort(order);
    return show("COMPLETE", result.length + " unique boundary points.", () => frame(),result);
}

const giftWrap = input => solve(input,true);
const chain = input => solve(input,false);

export default {
    id: 587, title, stageOnly: true,
    subtitle: "Trace orientation tests and retain collinear boundary points.",
    fields: [
        {"key":"trees","label":"Points · JSON","type":"text","placeholder":"[[1,1],[2,2],[2,0],[2,4],[3,3],[4,2]]"}
    ],
    presets: [
        {"name":"Interior point","input":{"trees":"[[1,1],[2,2],[2,0],[2,4],[3,3],[4,2]]"}},
        {"name":"Collinear","input":{"trees":"[[1,2],[2,2],[4,2],[6,2]]"}},
        {"name":"Edge points","input":{"trees":"[[0,0],[1,0],[2,0],[2,2],[0,2],[1,1]]"}},
        {"name":"Singleton","input":{"trees":"[[4,5]]"}}
    ],
    randomInput() {
        const points = new Set(), count = 1+roll(10);
        while (points.size < count) points.add(roll(64));
        return {trees: JSON.stringify([...points].map(x => [x%8,Math.floor(x/8)]))};
    },
    approaches: [{
        name: "Gift wrapping",
        subtitle: "Pivot from the leftmost point and include collinear points between endpoints.",
        code: `class Solution {
    int orientation(vector<int>& p, vector<int>& q, vector<int>& r)
    {
        return (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
    }
\x20\x20\x20\x20
    bool between(vector<int>& p, vector<int>& i, vector<int>& q)
    {
        return (i[0] >= p[0] && i[0] <= q[0] || i[0] <= p[0] && i[0] >= q[0])
            && (i[1] >= p[1] && i[1] <= q[1] || i[1] <= p[1] && i[1] >= q[1]);
    }
\x20\x20\x20\x20
public:
    vector<vector<int>> outerTrees(vector<vector<int>>& trees) {
        int n = trees.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        if (n < 4)
            return trees;
\x20\x20\x20\x20\x20\x20\x20\x20
        set<vector<int>> ss;
        sort(begin(trees), end(trees));
\x20\x20\x20\x20\x20\x20\x20\x20
        int p = 0;
        int left_most = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        do
        {
            int q = (p + 1) % n;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < n; ++i)
                if (i != p && i != q && orientation(trees[p], trees[i], trees[q]) < 0)
                    q = i;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < n; ++i)
                if (i != p && i != q && orientation(trees[p], trees[i], trees[q]) == 0 && between(trees[p], trees[i], trees[q]))
                    ss.insert(trees[i]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ss.insert(trees[q]);
            p = q;
        } while (p != left_most);
\x20\x20\x20\x20\x20\x20\x20\x20
        return vector<vector<int>>(begin(ss), end(ss));
    }
};`.split("\n"),
        trace: giftWrap
    }, {
        name: "Monotone chain",
        subtitle: "Scan in both directions and pop only positive orientation values.",
        code: `class Solution {
    int orientation(vector<int>& p, vector<int>& q, vector<int>& r)
    {
        return (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
    }
\x20\x20\x20\x20
public:
    vector<vector<int>> outerTrees(vector<vector<int>>& trees) {
        int n = trees.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<vector<int>> ret;
        sort(begin(trees), end(trees));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            while (ret.size() >= 2 && orientation(ret[ret.size() - 2], ret[ret.size() - 1], trees[i]) > 0)
                ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret.push_back(trees[i]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 1; i >= 0; --i)
        {
            while (ret.size() >= 2 && orientation(ret[ret.size() - 2], ret[ret.size() - 1], trees[i]) > 0)
                ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret.push_back(trees[i]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        set<vector<int>> ss(begin(ret), end(ret));
\x20\x20\x20\x20\x20\x20\x20\x20
        return vector<vector<int>>(begin(ss), end(ss));
    }
};`.split("\n"),
        trace: chain
    }]
};
