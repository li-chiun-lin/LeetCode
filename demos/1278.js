import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1278. Palindrome Partitioning III";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 422;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ s, k }) {
    if (!/^[a-z]{1,100}$/.test(s) || !Number.isInteger(k) || k < 1 || k > s.length)
        throw Error("Use 1–100 lowercase letters. Choose between 1 and s.length parts.");
    const n = s.length, show = playback();
    const cost = Array.from({ length: n }, () => Array(n).fill(-1));
    const dp = Array.from({ length: n }, () => Array(k).fill(-1));
    const cut = Array.from({ length: n }, () => Array(k));
    let frames = 0;
    function count(l, r) {
        if (l >= r) return 0;
        if (cost[l][r] === -1) cost[l][r] = Number(s[l] !== s[r]) + count(l + 1, r - 1);
        return cost[l][r];
    }
    function frame(i, j, left, head, tail, best, partition) {
        const clip = str => str.length > 30 ? str.slice(0, 14) + "…" + str.slice(-14) : str;
        const score = v => v >= n ? "∞" : v;
        return (pill, width) => {
            pill(112, 33, 178, "i=" + i + " · cuts=" + left, "indigo", 28);
            pill(width / 2, 101, width - 72, clip(partition ?? s.slice(i, j + 1) + " | " + s.slice(j + 1)), "indigo");
            const length = j - i + 1, pairs = Math.min(6, Math.ceil(length / 2));
            const pitch = Math.min(84, (width - 58) / pairs);
            for (let p = 0; p < pairs; p++) {
                const x = width / 2 + (p - (pairs - 1) / 2) * pitch;
                const a = s[i + p], b = s[j - p], tone = a === b ? "teal" : "crimson";
                pill(x, 157, pitch - 6, a, tone);
                pill(x, 200, pitch - 6, i + p === j - p ? "·" : b, tone);
            }
            pill(width / 2, 253, width - 72, "Head " + head + " + suffix " + score(tail) + " = " + score(head + tail), "brass");
            pill(width / 2, 302, width - 72, "Best · " + score(best), "emerald");
        };
    }
    function dfs(i, left) {
        if (!left) return count(i, n - 1);
        if (i === n) return n;
        if (dp[i][left] !== -1) return dp[i][left];
        let ans = n;
        for (let j = i; j < n - 1; j++) {
            const head = count(i, j), tail = dfs(j + 1, left - 1);
            if (head + tail < ans) {
                ans = head + tail;
                cut[i][left] = j;
            }
            if (frames++ <= 100) show("TRY CUT", "Split after index " + j + " · red pairs need edits.",
                frame(i, j, left, head, tail, ans));
        }
        dp[i][left] = ans;
        return ans;
    }
    const answer = dfs(0, k - 1), parts = [];
    let start = 0;
    for (let left = k - 1; left; left--) {
        const end = cut[start][left] + 1;
        parts.push(s.slice(start, end));
        start = end;
    }
    parts.push(s.slice(start));
    const j = parts[0].length - 1, head = count(0, j);
    const paint = frame(0, j, k - 1, head, answer - head, answer, parts.join(" | "));
    if (k === 1) show("MIRROR", "Compare the outer letters and move inward.", paint);
    return show("COMPLETE", "Minimum changes · " + answer, paint, answer);
}

export default {
    id: 1278, title, stageOnly: true,
    subtitle: "Memoize mirrored mismatches and try each first cut with the remaining suffix.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase string","placeholder":"abc"},
        {"key":"k","type":"number","label":"Palindrome count","placeholder":"2"}
    ],
    presets: [
        {"name":"One change","input":{"s":"abc","k":2}},
        {"name":"Exact split","input":{"s":"aabbc","k":3}},
        {"name":"One palindrome","input":{"s":"abcda","k":1}},
        {"name":"Compare cuts","input":{"s":"leetcode","k":3}}
    ],
    randomInput() {
        const s = Array.from({ length: 4 + roll(5) }, () => "abcd"[roll(4)]).join("");
        return { s, k: 1 + roll(s.length) };
    },
    code: `class Solution {
public:
    int palindromePartition(string s, int k) {
        int n = size(s);
        vector<vector<int>> cost(n, vector<int>(n, -1));
        vector<vector<int>> dp(n, vector<int>(k, -1));

        function<int(int, int)> count = [&](int l, int r)
        {
            if (l >= r)
                return 0;

            if (cost[l][r] == -1)
                cost[l][r] = (s[l] != s[r]) + count(l + 1, r - 1);

            return cost[l][r];
        };

        function<int(int, int)> dfs = [&](int i, int k)
        {
            if (k == 0)
                return count(i, n - 1);

            if (i == n)
                return n;

            if (dp[i][k] != -1)
                return dp[i][k];

            int ans = n;

            for (int j = i; j < n - 1; ++j)
                ans = min(ans, count(i, j) + dfs(j + 1, k - 1));

            return dp[i][k] = ans;
        };

        return dfs(0, k - 1);
    }
};`.split("\n"),
    trace
};
