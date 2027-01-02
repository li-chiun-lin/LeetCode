import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1444. Number of Ways of Cutting a Pizza";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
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

function trace({ pizza, k }) {
    const show = playback();
    if (typeof pizza === "string") pizza = JSON.parse(pizza);

    const m = pizza.length, n = pizza[0]?.length;
    if (!n || pizza.some(row => row.length !== n || /[^A.]/.test(row)) || !Number.isInteger(k) || k < 1)
        throw Error("Use rectangular rows of A and . and a positive piece count.");
    const prefix = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--)
        for (let j = n - 1; j >= 0; j--)
            prefix[i][j] = prefix[i][j + 1] + prefix[i + 1][j] - prefix[i + 1][j + 1] + Number(pizza[i][j] === "A");
    const memo = new Map();
    function board(r, c, cuts, ways, x = r, y = c) {
        return [
            ...pizza.map((row, i) => ["Row " + i, [...row], [...row].map((_, j) =>
                i < r || j < c ? "neutral" : i < x || j < y ? "brass" : "teal")]),
            ["State", ["Cuts " + cuts, "Apples " + prefix[r][c], "Ways " + ways], ["indigo", "teal", "emerald"]]
        ];
    }
    function dfs(r, c, cuts) {
        const key = [cuts, r, c].join(",");
        let ans = 0;
        const build = () => board(r, c, cuts, ans);
        if (!prefix[r][c] || !cuts || memo.has(key)) {
            ans = !prefix[r][c] ? 0 : !cuts ? 1 : memo.get(key);
            show(memo.has(key) ? "REUSE" : "BASE", !prefix[r][c] ? "No apple remains." :
                !cuts ? "The last piece has an apple." : "Reuse the saved count.", build);
            return ans;
        }
        function cut(x, y) {
            const valid = prefix[r][c] > prefix[x][y];
            const split = () => board(r, c, cuts, ans, x, y);
            show(x > r ? "HORIZONTAL" : "VERTICAL", valid ? "Give away gold and recurse on teal." : "Skip the apple-free gold piece.", split);
            if (!valid) return;
            const extra = dfs(x, y, cuts - 1);
            ans = (ans + extra) % 1000000007;
            show("ADD", "This cut contributes " + extra + " ways.", split);
        }
        for (let i = r + 1; i < m; i++) cut(i, c);
        for (let j = c + 1; j < n; j++) cut(r, j);
        memo.set(key, ans);
        show("STORE", "Save the subtotal for this rectangle.", build);
        return ans;
    }
    const result = dfs(0, 0, k - 1);
    return show("COMPLETE", result + " ways to serve " + k + " pieces.", () => board(0, 0, k - 1, result), result);
}

export default {
    id: 1444, title, stageOnly: true,
    subtitle: "Count apples in each bottom-right rectangle. Try horizontal cuts before vertical cuts and cache each subtotal.",
    fields: [
        {"key":"pizza","type":"text","label":"Pizza rows (JSON)","placeholder":"[\"A..\",\"AAA\",\"...\"]"},
        {"key":"k","type":"number","label":"Pieces","placeholder":"3"}
    ],
    presets: [
        {"name":"Three pieces","input":{"pizza":"[\"A..\",\"AAA\",\"...\"]","k":3}},
        {"name":"No apples","input":{"pizza":"[\"..\",\"..\"]","k":1}},
        {"name":"One piece","input":{"pizza":"[\".A\"]","k":1}}
    ],
    randomInput() {
        return { pizza: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => roll(2) ? "A" : ".").join(""))), k: 2 + roll(2) };
    },
    code: `class Solution {
    int dfs(int m, int n, int k, int r, int c, vector<vector<vector<int>>>& dp, vector<vector<int>>& prefix)
    {
        if (prefix[r][c] == 0)
            return 0;

        if (k == 0)
            return 1;

        if (dp[k][r][c] != -1)
            return dp[k][r][c];

        long long ans = 0;
        int mod = 1e9 + 7;

        for (int i = r + 1; i < m; ++i)
            if (prefix[r][c] - prefix[i][c] > 0)
                ans = (ans + dfs(m, n, k - 1, i, c, dp, prefix)) % mod;

        for (int j = c + 1; j < n; ++j)
            if (prefix[r][c] - prefix[r][j] > 0)
                ans = (ans + dfs(m, n, k - 1, r, j, dp, prefix)) % mod;

        return dp[k][r][c] = ans;
    }

public:
    int ways(vector<string>& pizza, int k) {
        int m = pizza.size();
        int n = pizza[0].size();

        vector<vector<vector<int>>> dp(k,
            vector<vector<int>>(m,
            vector<int>(n, -1)));

        vector<vector<int>> prefix(m + 1, vector<int>(n + 1));

        for (int i = m - 1; i >= 0; --i)
            for (int j = n - 1; j >= 0; --j)
                prefix[i][j] = prefix[i][j + 1] + prefix[i + 1][j] - prefix[i + 1][j + 1] + (pizza[i][j] == 'A');

        return dfs(m, n, k - 1, 0, 0, dp, prefix);
    }
};`.split("\n"),
    trace
};
