import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
    TONES, FONT_MONO, svgEl
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state);
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "688. Knight Probability in Chessboard", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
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

function paint({dp,move,total}, w, pill, svg) {
    const n = dp.length, side = Math.min(w-60,390,n*86);
    const cell = side/n, peak = Math.max(...dp.flat());
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            const p = dp[i][j], x = (w-side)/2+j*cell, y = 76+i*cell;
            const tile = (fill,opacity) => svg.appendChild(svgEl("rect", {
                x,y,width:cell-1,height:cell-1,rx:Math.min(6,cell/6),fill,opacity
            }));
            tile((i+j)%2 ? TONES.indigo.border : TONES.neutral.border,0.35);
            if (!p) continue;
            tile(TONES.teal.border,0.2+0.8*p/peak);
            if (cell >= 40) pill(x+cell/2,y+cell/2,cell-4,
                p < 0.001 ? p.toExponential(0) : +p.toFixed(4),"teal",24,13);
        }
    }
    pill(w/2,side+117,w-48,"Move " + move + "   ·   P = " + total.toPrecision(7),"indigo");
    return side+152;
}

export default {
    id: 688,
    title: "688. Knight Probability in Chessboard",
    subtitle: "Distribute each square’s probability over eight moves and retain legal landings.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"n","type":"number","placeholder":"3"},
        {"key":"k","label":"k","type":"number","placeholder":"2"},
        {"key":"row","label":"row","type":"number","placeholder":"0"},
        {"key":"column","label":"column","type":"number","placeholder":"0"}
    ],
    presets: [
        {"name":"Corner escape","input":{"n":3,"k":2,"row":0,"column":0}},
        {"name":"Central start","input":{"n":8,"k":4,"row":3,"column":4}},
        {"name":"No moves","input":{"n":1,"k":0,"row":0,"column":0}},
        {"name":"No landing","input":{"n":2,"k":1,"row":1,"column":0}}
    ],
    randomInput() {
        const n = 1+roll(9);
        return {n,k:roll(7),row:roll(n),column:roll(n)};
    },
    code: `class Solution {
public:
    double knightProbability(int n, int k, int row, int column) {
        int di[] = {2, 2, 1, 1, -1, -1, -2, -2};
        int dj[] = {1, -1, 2, -2, 2, -2, 1, -1};
        vector<vector<double>> dp(n, vector<double>(n));
\x20\x20\x20\x20\x20\x20\x20\x20
        dp[row][column] = 1.0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (k --)
        {
            vector<vector<double>> dp2(n, vector<double>(n));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < n; ++j)
                {
                    double p = dp[i][j] / 8.0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    for (int d = 0; d < 8; ++d)
                    {
                        int ii = i + di[d];
                        int jj = j + dj[d];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (0 <= min(ii, jj) && max(ii, jj) < n)
                            dp2[ii][jj] += p;
                    }
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dp = dp2;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        double ret = 0.0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& r : dp)
            ret += accumulate(begin(r), end(r), 0.0);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({n,k,row,column}) {
        check([n,k,row,column].every(Number.isInteger) && n >= 1 && n <= 25 &&
            k >= 0 && k <= 100 && row >= 0 && column >= 0 && row < n && column < n,
            "Use a board of size 1–25, 0–100 moves and a starting square on the board.");
        const show = playback();
        const board = () => Array.from({length:n}, () => Array(n).fill(0));
        const di = [2,2,1,1,-1,-1,-2,-2], dj = [1,-1,2,-2,2,-2,1,-1];
        let dp = board();
        dp[row][column] = 1;
        for (let move = 0; move <= k; move++) {
            let total = 0;
            for (const line of dp) total += line.reduce((a,b) => a+b,0);
            const state = {dp,move,total};
            if (move === k) return show("COMPLETE","Sum all remaining square probabilities.",state,total);
            show(move ? "LAND" : "START",move ? "Brighter squares hold more probability." :
                "Start with probability 1. Each move gets one eighth.",state);
            const next = board();
            for (let i = 0; i < n; i++) {
                for (let j = 0; j < n; j++) {
                    const p = dp[i][j]/8;
                    for (let d = 0; d < 8; d++) {
                        const x = i+di[d], y = j+dj[d];
                        if (x >= 0 && y >= 0 && x < n && y < n) next[x][y] += p;
                    }
                }
            }
            dp = next;
        }
    }
};
