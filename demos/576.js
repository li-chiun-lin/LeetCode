import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "576. Out of Boundary Paths";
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
                drawPill(svg, 116, 33, 190, 28, "Rolling path counts", {...TONES.indigo, fontSize: 14});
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

function trace({m,n,maxMove,startRow,startColumn}) {
    check([m,n,maxMove,startRow,startColumn].every(Number.isInteger) && m <= 50 && n <= 50 &&
        startRow >= 0 && startRow < m && startColumn >= 0 && startColumn < n && maxMove >= 0 && maxMove <= 50,
        "Use dimensions 1–50, moves 0–50 and a valid starting cell.");
    const show = playback(), mod = 1000000007, d = [1,0,-1,0,1];
    const dp = Array.from({length: 2}, () => Array.from({length: m}, () => Array(n).fill(0)));
    dp[1][startRow][startColumn] = 1;
    let total = 0;
    function frame(layer, move) {
        const top = Math.max(0,Math.min(startRow-3,m-8));
        const left = Math.max(0,Math.min(startColumn-2,n-5));
        const rows = dp[layer].slice(top,top+8).map((row,i) => {
            const cells = row.slice(left,left+5);
            return ["Row "+(i+top),cells,!move && top+i === startRow ? startColumn-left : -1,
                cells.flatMap((v,j) => v ? [j] : [])];
        });
        return {rows: [["Move", [move, "dp["+layer+"]"]], ["Column", rows[0][1].map((_,i) => left+i)],
            ...rows, ["Escaped", [total], 0]]};
    }
    show("SEED", "One path starts inside the grid.", () => frame(1,0));
    for (let k = 0; k < maxMove; k++) {
        const idx = k & 1, prev = dp[1-idx], before = total;
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < n; j++) {
                const edges = (i === m-1) + (j === n-1) + (i === 0) + (j === 0);
                total = (total + edges * prev[i][j]) % mod;
                dp[idx][i][j] = 0;
                for (let x = 0; x < 4; x++) {
                    const a = i+d[x], b = j+d[x+1];
                    if (a >= 0 && a < m && b >= 0 && b < n)
                        dp[idx][i][j] = (dp[idx][i][j] + prev[a][b]) % mod;
                }
            }
        }
        show("ADVANCE", "New exits (mod M) = " + (total-before+mod)%mod, () => frame(idx,k+1));
    }
    return show("COMPLETE", "Total exits (mod M) = " + total, () => frame(1-(maxMove&1),maxMove),total);
}

export default {
    id: 576, title, stageOnly: true,
    subtitle: "Count each exposed edge separately, then sum neighbors into the next layer modulo 1,000,000,007.",
    fields: [
        {"key":"m","label":"m","type":"number","placeholder":"2"},
        {"key":"n","label":"n","type":"number","placeholder":"2"},
        {"key":"maxMove","label":"maxMove","type":"number","placeholder":"2"},
        {"key":"startRow","label":"startRow","type":"number","placeholder":"0"},
        {"key":"startColumn","label":"startColumn","type":"number","placeholder":"0"}
    ],
    presets: [
        {"name":"Corner","input":{"m":2,"n":2,"maxMove":2,"startRow":0,"startColumn":0}},
        {"name":"Narrow lane","input":{"m":1,"n":3,"maxMove":3,"startRow":0,"startColumn":1}},
        {"name":"Four exits","input":{"m":1,"n":1,"maxMove":4,"startRow":0,"startColumn":0}},
        {"name":"No moves","input":{"m":3,"n":4,"maxMove":0,"startRow":1,"startColumn":2}}
    ],
    randomInput() {
        const m = 1+roll(4), n = 1+roll(5);
        return {m,n,maxMove: roll(7),startRow: roll(m),startColumn: roll(n)};
    },
    code: `class Solution {
public:
    int findPaths(int m, int n, int maxMove, int startRow, int startColumn) {
        vector<vector<vector<int>>> dp(2, vector<vector<int>>(m, vector<int>(n)));
        dp[1][startRow][startColumn] = 1;
        int mod = 1e9 + 7;
        int d[] = {1, 0, -1, 0, 1};
        int ret = 0;
\x20
        for (int k = 0; k < maxMove; ++k)
        {
            int idx = k & 1;
            int prv = 1 - idx;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < m; ++i)
                for (int j = 0; j < n; ++j)
                {
                    if (i == m - 1)
                        ret = (ret + dp[prv][i][j]) % mod;
                    if (j == n - 1 )
                        ret = (ret + dp[prv][i][j]) % mod;
                    if (i == 0)
                        ret = (ret + dp[prv][i][j]) % mod;
                    if (j == 0)
                        ret = (ret + dp[prv][i][j]) % mod;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    dp[idx][i][j] = 0;
                    for (int x = 0; x < 4; ++x)
                    {
                        int ii = i + d[x];
                        int jj = j + d[x + 1];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (0 <= ii && ii < m && 0 <= jj && jj < n)
                            dp[idx][i][j] = (dp[idx][i][j] + dp[prv][ii][jj]) % mod;
                    }
                }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace: trace
};
