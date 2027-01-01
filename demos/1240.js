import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1240. Tiling a Rectangle with the Fewest Squares";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 294;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, chart);
                drawCard(svg, 16, 280, width - 32, top - 272);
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

function plot(svg, width, { h,w,tiles }) {
    const unit = Math.min(192/h, (width-48)/w);
    tiles.forEach(([x,y,s], index) => {
        const size = s*unit, left = width/2 + (x-w/2)*unit, top = 168 + (y-h/2)*unit;
        const tone = [TONES.teal, TONES.brass, TONES.indigo, TONES.emerald][index%4];
        drawCard(svg, left, top, size, size, tone.border, 1.5, tone.fill, 2);
        svg.appendChild(svgEl("text", {x: left+size/2, y: top+size/2, "text-anchor": "middle",
            "dominant-baseline": "central", "font-family": FONT_MONO, "font-size": Math.min(21,size*.62), fill: tone.fg}, s));
    });
}

function trace({ n, m }) {
    if (![n,m].every(v => Number.isInteger(v) && v >= 1 && v <= 13)) throw Error("Use sides from 1 to 13.");
    const show = playback();
    const dp = Array.from({length: Math.min(n,m)+1}, () => Array(Math.max(n,m)+1).fill(-1));
    const cuts = new Map();

    // Replay the winning cuts in local coordinates, transposing tall pieces.
    function layout(h,w) {
        if (!h || !w) return [];
        if (h > w) return layout(w,h).map(([x,y,s]) => [y,x,s]);
        if (h === w) return [[0,0,h]];
        if (h === 1) return Array.from({length:w}, (_,x) => [x,0,1]);
        const [i,j] = cuts.get(h + "," + w);
        const shift = (tiles,x,y) => tiles.map(([u,v,s]) => [x+u,y+v,s]);
        if (!i) return [[0,0,h], ...shift(layout(h,w-h),h,0)];
        const a = w-i, b = h-i;
        return [[0,0,j], [a,b,i], ...shift(layout(b,w-j),j,0),
            ...shift(layout(j-b,a-j),j,b), ...shift(layout(h-j,a),0,j)];
    }
    function state(h,w,count) {
        return { chart: { h,w,tiles: layout(h,w) }, rows: [
            ["Rectangle", [h + " × " + w, count + " squares"], ["indigo","emerald"]]
        ] };
    }
    function dfs(h,w) {
        if (h > w) [h,w] = [w,h];
        if (dp[h][w] !== -1) return dp[h][w];
        if (h === w) return 1;
        if (!h || !w) return 0;
        if (h === 1) return w;
        const key = h + "," + w;
        let r = dfs(h,w-h) + 1;
        cuts.set(key, [0,0]);
        show("FIRST CUT", "Place a square spanning the shorter side.", () => state(h,w,r));
        for (let i = h-1, a = w-h+1, b = 1; i > 0; --i, ++a, ++b) {
            for (let j = b; j <= a && j <= h; ++j) {
                const cost = dfs(b,w-j) + dfs(a-j,j-b) + dfs(h-j,a) + 2;
                if (cost < r) {
                    r = cost;
                    cuts.set(key, [i,j]);
                    show("IMPROVE", "Use corner squares of sides " + j + " and " + i + ".", () => state(h,w,r));
                }
            }
        }
        dp[h][w] = r;
        show("MEMOIZE", "Save the minimum for this rectangle.", () => state(h,w,r));
        return r;
    }
    const result = dfs(n,m);
    return show("COMPLETE", "Minimum square count · " + result, () => state(n,m,result), result);
}

export default {
    id: 1240, title, stageOnly: true,
    subtitle: "Memoize the smaller side first. Compare a full square cut with two offset squares.",
    fields: [
        {"key":"n","type":"number","label":"Height (1–13)","placeholder":"2"},
        {"key":"m","type":"number","label":"Width (1–13)","placeholder":"3"}
    ],
    presets: [
        {"name":"Narrow","input":{"n":2,"m":3}},
        {"name":"Offset","input":{"n":5,"m":8}},
        {"name":"Square","input":{"n":4,"m":4}},
        {"name":"Eleven by thirteen","input":{"n":11,"m":13}}
    ],
    randomInput() {
        return { n: 1 + roll(9), m: 1 + roll(9) };
    },
    code: `class Solution {
public:
    int tilingRectangle(int n, int m) {
        vector<vector<int>> dp(min(n, m) + 1, vector<int>(max(n, m) + 1, -1));

        function<int(int, int)> dfs = [&](int n, int m)
        {
            if (n > m)
                swap(n, m);

            if (dp[n][m] != -1)
                return dp[n][m];

            if (n == m)
                return 1;
            else if (n == 0 || m == 0)
                return 0;
            else if (n == 1)
                return m;

            int r = dfs(n, m - n) + 1;

            for (int i = n - 1, a = m - n + 1, b = 1; i > 0; --i, ++a, ++b)
                for (int j = b; j <= a && j <= n; ++j)
                    r = min(r, dfs(b, m - j) + dfs(a - j, j - b) + dfs(n - j, a) + 2);

            return dp[n][m] = r;
        };

        return dfs(n, m);
    }
};`.split("\n"),
    trace
};
