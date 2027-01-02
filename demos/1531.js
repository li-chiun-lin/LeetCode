import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1531. String Compression II";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ s, k }) {
    const show = playback();
    if (!/^[a-z]*$/.test(s) || k < 0 || !Number.isInteger(k)) throw Error("Use lowercase letters and a nonnegative budget.");
    const n = s.length, inf = 1000000007;
    const dp = Array.from({ length: n }, () => []);
    function dfs(i, budget) {
        if (budget < 0) return inf;
        if (i >= n || n - i <= budget) return 0;
        if (dp[i][budget] !== undefined) return dp[i][budget];
        const counts = Array(26).fill(0), costs = [];
        let best = inf, most = 0, end = i, keep = "", leader = "", removed = 0;
        for (let j = i; j < n; j++) {
            const freq = ++counts[s.charCodeAt(j) - 97];
            if (freq > most) {
                most = freq;
                leader = s[j];
            }
            const drop = j - i + 1 - most;
            const digits = most === 1 ? 0 : most < 10 ? 1 : most < 100 ? 2 : 3;
            const cost = 1 + digits + dfs(j + 1, budget - drop);
            costs.push(cost >= inf ? "∞" : cost);
            if (cost < best) {
                best = cost;
                end = j;
                keep = leader + (most === 1 ? "" : most);
                removed = drop;
            }
        }
        dp[i][budget] = best;
        show("MEMOIZE", "dp[" + i + "][" + budget + "] = " + best + " · delete " + removed + " in first run", () => [
            ["Suffix", [...s.slice(i)], [...s.slice(i)].map((ch, p) => p + i > end ? "neutral" :
                ch === keep[0] ? "teal" : "crimson")],
            ["End j", costs.map((_, p) => i + p)],
            ["Cost", costs, costs.map((_, p) => i + p === end ? "emerald" : "neutral")],
            ["First run", [keep], ["teal"]]
        ]);
        return best;
    }
    const result = dfs(0, k);
    return show("MINIMUM", result ? "Shortest encoded length = " + result : "The budget covers the whole string.", () => [
        ["Input", [...s]], ["Budget", [k]], ["Length", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1531, title, stageOnly: true,
    subtitle: "Try every first run and memoize the shortest encoding of each suffix.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"aaabcccd"},
        {"key":"k","type":"number","label":"Deletion budget","placeholder":"2"}
    ],
    presets: [
        {"name":"Merge runs","input":{"s":"aaabcccd","k":2}},
        {"name":"Bridge a gap","input":{"s":"aabbaa","k":2}},
        {"name":"Two digits","input":{"s":"aaaaaaaaaa","k":0}},
        {"name":"Delete all","input":{"s":"abc","k":3}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abc"[roll(3)]).join(""), k: roll(4) };
    },
    code: `class Solution {
    int len(int x)
    {
        if (x == 1)
            return 0;

        if (x < 10)
            return 1;

        if (x < 100)
            return 2;

        return 3;
    }

    int inf = 1e9 + 7;

    int dfs(string& s, int i, int k, vector<vector<int>>& dp)
    {
        if (k < 0)
            return inf;

        int n = dp.size();

        if (n <= i || n - i <= k)
            return 0;

        if (dp[i][k] != -1)
            return dp[i][k];

        int ret = inf;
        int most = 0;

        vector<int> cnt(26);

        for (int j = i; j < n; ++j)
        {
            most = max(most, ++ cnt[s[j] - 'a']);
            ret = min(ret, 1 + len(most) + dfs(s, j + 1, k - (j - i + 1 - most), dp));
        }

        return dp[i][k] = ret;
    }

public:
    int getLengthOfOptimalCompression(string s, int k) {
        vector<vector<int>> dp(s.size(), vector<int>(k + 1, -1));

        return dfs(s, 0, k, dp);
    }
};`.split("\n"),
    trace
};
