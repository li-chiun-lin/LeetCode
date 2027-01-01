import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "943. Find the Shortest Superstring";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function overlap(a, b) {
    for (let i = 0; i < a.length; i++)
        if (b.startsWith(a.slice(i))) return b.length - a.length + i;
    return b.length;
}

function trace({ words }) {
    const w = JSON.parse(words);
    if (!Array.isArray(w) || w.length < 2 || w.length > 5 ||
        !w.every(x => typeof x === "string" && /^[a-z]{1,20}$/.test(x)))
        throw Error("Use 2–5 lowercase words of up to 20 letters.");
    const show = playback(), n = w.length;
    const dst = w.map(a => w.map(b => overlap(a, b)));
    let best = "", candidate = "";
    const clip = s => s.length > 46 ? "…" + s.slice(-45) : s || "—";
    function build(u, mask, cost) {
        const colors = w.map((_, j) => j === u ? "brass" : mask & (1 << j) ? "teal" : "neutral");
        return [
            ["Words", w.map(x => x.length > 7 ? x.slice(0, 6) + "…" : x), colors],
            ["Added", dst[u].map((d, j) => mask & (1 << j) ? "·" : d)],
            ["State", [mask.toString(2).padStart(n, "0"), "Cost " + cost], ["indigo", "brass"]],
            ["Path", [clip(candidate)], ["teal"]],
            ["Best", [clip(best)], ["emerald"]]
        ];
    }
    for (let i = 0; i < n; i++) {
        const table = () => w.map(() => Array(1 << n).fill(-1));
        const dp = table(), path = table();
        function dfs(u, mask) {
            if (dp[u][mask] !== -1) return dp[u][mask];
            let cost = Infinity;
            for (let v = 0; v < n; v++) {
                if (mask & (1 << v)) continue;
                const r = dst[u][v] + dfs(v, mask | (1 << v));
                if (r < cost) {
                    cost = r;
                    path[u][mask] = v;
                }
            }
            dp[u][mask] = cost === Infinity ? 0 : cost;
            if (path[u][mask] !== -1 && (i === 0 || mask === (1 << i)))
                show("MEMOIZE", "From " + w[u] + " choose " + w[path[u][mask]] + ".", () => build(u, mask, cost));
            return dp[u][mask];
        }
        candidate = "";
        let p = i, mask = 1 << i;
        dfs(i, mask);
        candidate = w[i];
        while (path[p][mask] !== -1) {
            const q = path[p][mask], added = dst[p][q];
            candidate += w[q].slice(w[q].length - added);
            mask |= 1 << q;
            p = q;
            show("APPEND", "Add " + added + " letters · cost counts letters left.", () => build(p, mask, dp[p][mask]));
        }
        if (!best || candidate.length < best.length) best = candidate;
        show("COMPARE", "Keep the first shortest path so far.", () => build(p, mask, 0));
    }
    return show("COMPLETE", "Shortest length · " + best.length, () =>
        Array.from({ length: Math.ceil(best.length / 32) }, (_, i) =>
            [i ? "…" : "Best", [best.slice(i * 32, i * 32 + 32)], ["emerald"]]), best);
}

export default {
    id: 943, title, stageOnly: true,
    subtitle: "Minimize added characters with a fresh memo table for each starting word.",
    fields: [
        {"key":"words","type":"text","label":"2–5 short words (JSON)","placeholder":"[\"cat\",\"ate\",\"tea\"]"}
    ],
    presets: [
        {"name":"Chain","input":{"words":"[\"cat\",\"ate\",\"tea\"]"}},
        {"name":"Cycle","input":{"words":"[\"ab\",\"bc\",\"ca\"]"}},
        {"name":"Disjoint","input":{"words":"[\"alex\",\"loves\",\"code\"]"}}
    ],
    randomInput() {
        const pool = ["cat", "ate", "tea", "ear", "arc", "rat"];
        return { words: JSON.stringify(Array.from({ length: 4 }, () => pool.splice(roll(pool.length), 1)[0])) };
    },
    code: `class Solution {
    int overlap(string& a, string& b)
    {
        for (int i = 0; i < size(a); ++i)
            if (b.rfind(a.substr(i), 0) == 0)
                return size(b) - size(a) + i;

        return size(b);
    }

    int dfs(int u, int visited, vector<vector<int>>& dst, vector<vector<int>>& path, vector<vector<int>>& dp)
    {
        int ans = INT_MAX;
        int nxt = -1;

        if (dp[u][visited] != -1)
            return dp[u][visited];

        for (int v = 0; v < size(dst); ++v)
        {
            if (visited & (1 << v))
                continue;

            int r = dst[u][v] + dfs(v, visited | (1 << v), dst, path, dp);

            if (ans > r)
            {
                ans = r;
                nxt = v;
            }
        }

        path[u][visited] = nxt;

        return dp[u][visited] = (ans == INT_MAX ? 0 : ans);
    }

public:
    string shortestSuperstring(vector<string>& words) {
        int n = size(words);
        vector<vector<int>> dst(n, vector<int>(n));

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                dst[i][j] = overlap(words[i], words[j]);

        string ans = "";

        for (int i = 0; i < n; ++i)
        {
            vector<vector<int>> path(n, vector<int>(1 << n, -1));
            vector<vector<int>> dp(n, vector<int>(1 << n, -1));

            dfs(i, 1 << i, dst, path, dp);

            string ret = words[i];
            int mask = 1 << i;
            int p = i;
            int q = path[p][mask];

            while (q != -1)
            {
                ret += words[q].substr(size(words[q]) - dst[p][q]);
                mask |= 1 << q;
                p = q;
                q = path[p][mask];
            }

            if (ans.empty() || ans.size() > ret.size())
                ans = ret;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
