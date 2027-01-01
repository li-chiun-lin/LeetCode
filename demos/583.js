import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "583. Delete Operation for Two Strings";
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
                drawPill(svg, 116, 33, 190, 28, "Prefix table", {...TONES.indigo, fontSize: 14});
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

function solve({word1: a, word2: b}, lcs) {
    check([a,b].every(s => typeof s === "string" && /^[a-z]{0,500}$/.test(s)), "Use up to 500 lowercase letters.");
    const show = playback(), m = a.length, n = b.length;
    const pad = Number(lcs);
    const dp = Array.from({length: m+pad}, () => Array(n+pad).fill(0));
    // Track written zeros separately for the display only.
    const written = dp.map(row => row.map(() => false));
    function frame(i,j) {
        const top = Math.max(0,i-7), left = Math.max(0,j-7);
        const cols = Array.from({length: Math.min(8,n+pad-left)}, (_,k) => k+left);
        const rows = [[lcs ? "LCS" : "Deletes", cols.map(k => b[k-pad] ?? "∅"), j-left]];
        for (let r = top; r < Math.min(m+pad,top+8); r++) {
            const cells = cols.map(c => written[r][c] || (lcs && (!r || !c)) ? dp[r][c] : "·");
            rows.push([a[r-pad] ?? "∅", cells, r === i ? j-left : -1,
                cols.flatMap((c,k) => written[r][c] ? [k] : [])]);
        }
        return {rows};
    }
    function record(i,j,value,note) {
        dp[i][j] = value;
        written[i][j] = true;
        show(lcs ? "LCS" : "COST", note + " = " + value, () => frame(i,j));
        return value;
    }
    function dfs(i,j) {
        if (i < 0) return j+1;
        if (j < 0) return i+1;
        if (dp[i][j]) return dp[i][j];
        if (a[i] === b[j]) return record(i,j,dfs(i-1,j-1),"Keep " + a[i] + " · diagonal cost");
        const d1 = dfs(i-1,j), d2 = dfs(i,j-1);
        return record(i,j,Math.min(d1,d2)+1,"1 + min(" + d1 + ", " + d2 + ")");
    }
    let result;
    if (lcs) {
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < n; j++) {
                if (a[i] === b[j]) record(i+1,j+1,dp[i][j]+1,"Diagonal + 1");
                else record(i+1,j+1,Math.max(dp[i][j+1],dp[i+1][j]),"max(above, left)");
            }
        }
        result = (m-dp[m][n]) + (n-dp[m][n]);
    } else result = dfs(m-1,n-1);
    const note = lcs ? m + " + " + n + " − 2 × " + dp[m][n] : "Minimum deletions";
    return show("COMPLETE", note + " = " + result, () => frame(m-1+pad,n-1+pad),result);
}

const deletionCost = input => solve(input,false);
const subsequence = input => solve(input,true);

export default {
    id: 583, title, stageOnly: true,
    subtitle: "Compare deletion costs with longest common subsequence lengths.",
    fields: [
        {"key":"word1","label":"word1","type":"text","placeholder":"sea"},
        {"key":"word2","label":"word2","type":"text","placeholder":"eat"}
    ],
    presets: [
        {"name":"Shared middle","input":{"word1":"sea","word2":"eat"}},
        {"name":"Identical","input":{"word1":"abc","word2":"abc"}},
        {"name":"Disjoint","input":{"word1":"ab","word2":"cd"}},
        {"name":"Repeated","input":{"word1":"banana","word2":"ana"}}
    ],
    randomInput() {
        const word = n => Array.from({length: n}, () => "abcd"[roll(4)]).join("");
        return {word1: word(5), word2: word(4)};
    },
    approaches: [{
        name: "Recursive deletion cost",
        subtitle: "Keep equal letters or pay one deletion for the cheaper branch.",
        code: `class Solution {
public:
    int dfs(string &w1, string &w2, int i, int j,\x20
            vector<vector<int>> &dp)
    {
        if (i < 0)
            return j + 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (j < 0)
            return i + 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (dp[i][j])
            return dp[i][j];
\x20\x20\x20\x20\x20\x20\x20\x20
        if (w1[i] == w2[j])
        {
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dp[i][j] = dfs(w1, w2, i - 1, j - 1, dp);
        }
        else
        {
            int d1 = dfs(w1, w2, i - 1, j, dp);
            int d2 = dfs(w1, w2, i, j - 1, dp);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dp[i][j] = min(d1, d2) + 1;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[i][j];
    }
    int minDistance(string word1, string word2) {
        vector<vector<int>> dp(word1.size(),\x20
                              vector<int>(word2.size()));\x20
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(word1, word2,\x20
                   word1.size() - 1, word2.size() - 1, dp);
    }
};`.split("\n"),
        trace: deletionCost
    }, {
        name: "Bottom-up LCS",
        subtitle: "Keep a longest common subsequence and delete the remaining letters.",
        code: `class Solution {
public:
    int minDistance(string word1, string word2) {
        int n1 = word1.size();
        int n2 = word2.size();
        vector<vector<int>> dp(n1 + 1, vector<int>(n2 + 1));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n1; ++i)
            for (int j = 0; j < n2; ++j)
                dp[i + 1][j + 1] = word1[i] == word2[j]
                    ? (dp[i][j] + 1)
                    : max(dp[i][j + 1], dp[i + 1][j]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return (n1 - dp[n1][n2]) + (n2 - dp[n1][n2]);
    }
};`.split("\n"),
        trace: subsequence
    }]
};
