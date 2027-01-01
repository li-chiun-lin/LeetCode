import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1035. Uncrossed Lines";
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

function plot(svg, width, { a, b, i, j, lines }) {
    const offset = (arr, k) => Math.max(0, Math.min(k - 2, arr.length - 8));
    const u = offset(a,i), v = offset(b,j);
    const x = (arr, k) => width / 2 + (k - (Math.min(arr.length,8)-1)/2) * Math.min(84,(width-60)/Math.min(arr.length,8));
    for (const [p,q] of lines) {
        if (p < u || p >= u+8 || q < v || q >= v+8) continue;
        svg.appendChild(svgEl("line", { x1: x(a,p-u), y1: 108, x2: x(b,q-v), y2: 238,
            stroke: TONES.teal.border, "stroke-width": 3 }));
    }
    function row(arr, start, active, y, side) {
        arr.slice(start,start+8).forEach((value,k) => {
            const tone = start+k === active ? "brass" : lines.some(pair => pair[side] === start+k) ? "teal" : "neutral";
            pill(svg, x(arr,k), y, width === 420 ? 40 : 60, value, tone);
        });
    }
    row(a,u,i,108,0);
    row(b,v,j,238,1);
}

function trace({ nums1: a, nums2: b }, bottomUp) {
    const show = playback(), n = a.length, m = b.length;
    const dp = Array.from({ length: n+1 }, () => Array(m+1).fill(0));
    function record(i, j, match, note) {
        show(bottomUp ? "FILL TABLE" : "DFS RETURN", note, "dp[" + i + "," + j + "] = " + dp[i][j],
            () => ({ a, b, i, j, lines: match < m ? [[i,match]] : [] }));
    }
    function dfs(i, j) {
        if (i === n || j === m) return 0;
        if (dp[i][j]) return dp[i][j];
        const skip = dfs(i+1,j);
        dp[i][j] = skip;
        let k = j;
        while (k < m && b[k] !== a[i]) k++;
        const take = k < m ? 1 + dfs(i+1,k+1) : 0;
        dp[i][j] = Math.max(skip,take);
        record(i,j,k,"Skip " + skip + " · take first match " + take);
        return dp[i][j];
    }
    if (bottomUp) {
        for (let i = n-1; i >= 0; i--) {
            for (let j = m-1; j >= 0; j--) {
                const equal = a[i] === b[j];
                dp[i][j] = equal ? 1 + dp[i+1][j+1] : Math.max(dp[i+1][j],dp[i][j+1]);
                record(i,j,equal ? j : m,equal ? "Match · add one to the diagonal." :
                    "Skip one end · max(" + dp[i+1][j] + ", " + dp[i][j+1] + ")");
            }
        }
    } else dfs(0,0);

    const lines = [];
    for (let i = 0, j = 0; i < n && j < m && dp[i][j];) {
        if (dp[i][j] === dp[i+1][j]) i++;
        else if (a[i] !== b[j] && bottomUp) j++;
        else {
            while (b[j] !== a[i]) j++;
            lines.push([i++,j++]);
        }
    }
    return show("COMPLETE", "Maximum uncrossed lines · " + dp[0][0], lines.length + " matches",
        () => ({ a, b, i: -1, j: -1, lines }), dp[0][0]);
}

export default {
    id: 1035, title, stageOnly: true,
    subtitle: "Compare suffixes and connect equal values in order.",
    fields: [
        {"key":"nums1","type":"array","label":"Top row","placeholder":"1,4,2"},
        {"key":"nums2","type":"array","label":"Bottom row","placeholder":"1,2,4"}
    ],
    presets: [
        {"name":"Crossing choices","input":{"nums1":[1,4,2],"nums2":[1,2,4]}},
        {"name":"Repeated values","input":{"nums1":[2,5,1,2,5],"nums2":[10,5,2,1,5,2]}},
        {"name":"No matches","input":{"nums1":[1,2],"nums2":[3,4]}}
    ],
    randomInput() {
        const row = () => Array.from({ length: 6 }, () => 1 + roll(4));
        return { nums1: row(), nums2: row() };
    },
    approaches: [{
        name: "C++ · Memoized DFS",
        subtitle: "Skip the top value or take its earliest available match.",
        code: `class Solution {
    int dfs(vector<int>& nums1, vector<int>& nums2, int i, int j, vector<vector<int>>& dp)
    {
        if (i == nums1.size() || j == nums2.size())
            return 0;

        if (dp[i][j])
            return dp[i][j];

        // don't take this one from nums1
        int dont = dfs(nums1, nums2, i + 1, j, dp);
        dp[i][j] = dont;

        // take this one from nums1
        int take = 0;
        int jj = j;

        while (jj < nums2.size() && nums2[jj] != nums1[i])
            ++ jj;

        if (jj < nums2.size())
            take = dfs(nums1, nums2, i + 1, jj + 1, dp) + 1;

        return dp[i][j] = max(dont, take);
    }

public:
    int maxUncrossedLines(vector<int>& nums1, vector<int>& nums2) {
        vector<vector<int>> dp(nums1.size(), vector<int>(nums2.size()));
        return dfs(nums1, nums2, 0, 0, dp);
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Suffix table",
        subtitle: "Fill the table from the bottom right.",
        code: `class Solution {
public:
    int maxUncrossedLines(vector<int>& nums1, vector<int>& nums2) {
        int n = nums1.size();
        int m = nums2.size();
        vector<vector<int>> dp(n + 1, vector<int>(m + 1));

        for (int i = n - 1; i >= 0; --i)
            for (int j = m - 1; j >= 0; --j)
                if (nums1[i] == nums2[j])
                    dp[i][j] = dp[i + 1][j + 1] + 1;
                else
                    dp[i][j] = max(dp[i + 1][j], dp[i][j + 1]);

        return dp[0][0];
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
