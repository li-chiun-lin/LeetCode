import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1000. Minimum Cost to Merge Stones";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 168;
                let y = 84;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);

                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ stones, k }) {
    const n = stones.length, show = playback(), inf = 1e9;
    if (!n || n > 30 || !stones.every(v => Number.isInteger(v) && v > 0 && v <= 100) ||
        !Number.isInteger(k) || k < 2 || k > 30) throw Error("Use 1–30 piles of 1–100 stones and k from 2 to 30.");
    const cost = v => v >= inf ? "∞" : v;
    const build = (l, r, p, value, split = r) => ({
        caption: "Merge " + k + " at a time", rows: [
            ["Piles", stones, stones.map((_, i) => i + 1 < l || i + 1 > r ? "neutral" :
                i + 1 <= split ? "brass" : "indigo")],
            ["Interval", ["[" + l + ", " + r + "]", "Goal " + p], ["brass", "teal"]],
            ["Cost", [cost(value)], [value >= inf ? "crimson" : "teal"]]
        ]
    });
    if ((n - 1) % (k - 1)) return show("IMPOSSIBLE",
        "Each move removes " + (k - 1) + " piles. Cannot reach one → −1", () => build(1, n, 1, inf), -1);
    const dp = Array.from({ length: n + 1 }, () =>
        Array.from({ length: n + 1 }, () => Array(k + 1).fill(0)));
    const prefix = [0];
    for (const v of stones) prefix.push(prefix.at(-1) + v);
    show("PREFIX SUMS", "Subtract two prefix sums to price a merge.", () => ({
        caption: "Merge " + k + " at a time", rows: [["Stones", stones], ["Prefix", prefix]]
    }));
    function dfs(l, r, p) {
        if (dp[l][r][p]) return dp[l][r][p];
        let ans = inf;
        if (l === r) {
            if (p === 1) ans = 0;
        } else if (p === 1) {
            const base = dfs(l, r, k);
            ans = base + prefix[r] - prefix[l - 1];
            show("MERGE", base >= inf ? "Cannot form " + k + " piles here." :
                cost(base) + " + " + (prefix[r] - prefix[l - 1]) + " stones = " + ans, () => build(l, r, p, ans));
        } else {
            for (let t = l; t < r; t++) {
                const left = dfs(l, t, p - 1), right = dfs(t + 1, r, 1);
                ans = Math.min(ans, left + right);
                show("SPLIT", "Split after " + t + " · " + cost(left) + " + " + cost(right) +
                    " · best " + cost(ans), () => build(l, r, p, ans, t));
            }
        }
        dp[l][r][p] = ans;
        return ans;
    }
    const result = dfs(1, n, 1);
    return show("COMPLETE", "Minimum total cost · " + result, () => build(1, n, 1, result), result);
}

export default {
    id: 1000, title, stageOnly: true,
    subtitle: "Memoize the cost of reducing each interval to p piles. Charge the interval sum on the final merge.",
    fields: [
        { key: "stones", type: "array", label: "Stones per pile", placeholder: "3,2,4,1" },
        { key: "k", type: "number", label: "Piles per merge", placeholder: "2" }
    ],
    presets: [
        { name: "Pair merges", input: { stones: [3,2,4,1], k: 2 } },
        { name: "Impossible", input: { stones: [3,2,4,1], k: 3 } },
        { name: "Triple merges", input: { stones: [3,5,1,2,6], k: 3 } },
        { name: "Single pile", input: { stones: [8], k: 2 } }
    ],
    randomInput() {
        return { stones: Array.from({ length: 3 + 2 * roll(4) }, () => 1 + roll(9)), k: 2 + roll(2) };
    },
    code: `class Solution {
public:
    int mergeStones(vector<int>& stones, int k) {
        int n = size(stones);

        if ((n - 1) % (k - 1) != 0)
            return -1;

        vector<vector<vector<int>>> dp(n + 1,
            vector<vector<int>>(n + 1,
            vector<int>(k + 1)));
        vector<int> prefix(n + 1);

        for (int i = 0; i < n; ++i)
            prefix[i + 1] = prefix[i] + stones[i];

        function<int(int, int, int)> dfs = [&](int l, int r, int p)
        {
            if (dp[l][r][p])
                return dp[l][r][p];

            int ans = 1e9;

            if (l == r)
            {
                if (p == 1)
                    ans = 0;
            }
            else if (p == 1)
            {
                ans = dfs(l, r, k) + prefix[r] - prefix[l - 1];
            }
            else
            {
                for (int t = l; t < r; ++t)
                    ans = min(ans, dfs(l, t, p - 1) + dfs(t + 1, r, 1));
            }

            return dp[l][r][p] = ans;
        };

        return dfs(1, n, 1);
    }
};`.split("\n"),
    trace
};
