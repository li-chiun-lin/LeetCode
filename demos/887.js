import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "887. Super Egg Drop";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 64;
                const height = top + 92 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 132);
                const left = width === 420 ? 122 : 184;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 36 + r * 54;
                    drawPill(svg, (left + 22) / 2, y, left - 34, 30, label, TONES.indigo);
                    const pitch = (width - left - 26) / Math.max(1, cells.length);
                    (cells.length ? cells : ["∅"]).forEach((v, i) => {
                        const limit = Math.floor((pitch - 22) / 5.2);
                        const text = String(v);
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 5, 36,
                            text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                            { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                    });
                });
                drawPill(svg, width / 2, height - 35, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ k, n }) {
    if (!Number.isInteger(k) || k < 1 || k > 100 || !Number.isInteger(n) || n < 0 || n > 10000)
        throw Error("Use 1–100 eggs and up to 10000 floors.");
    const show = playback();
    const dp = Array.from({ length: k + 1 }, () => new Int32Array(n + 1).fill(-1));
    let probes = 0;
    function dfs(eggs, floors) {
        if (floors < 2 || eggs === 1) return floors;
        if (dp[eggs][floors] !== -1) return dp[eggs][floors];
        let best = 1e6, l = 1, r = floors;
        while (l <= r) {
            const m = l + Math.floor((r - l) / 2);
            const left = dfs(eggs - 1, m - 1);
            const right = dfs(eggs, floors - m);
            const cost = Math.max(left, right) + 1;
            best = Math.min(best, cost);
            if (probes++ <= 100) show("DROP", left < right ? "Survival costs more · search higher." :
                "Breaking costs at least as much · search lower.", () => ({ rows: [
                ["State", [eggs + " eggs", floors + " floors"]],
                ["Low / try / high", [l, m, r], ["neutral", "brass"]],
                ["Breaks", [eggs - 1 + " eggs", m - 1 + " floors", left + " moves"], ["neutral", "neutral", "crimson"]],
                ["Survives", [eggs + " eggs", floors - m + " floors", right + " moves"], ["neutral", "neutral", "teal"]],
                ["Worst / best", ["1 + " + Math.max(left, right) + " = " + cost, best], ["brass", "emerald"]]
            ] }));
            if (left < right) l = m + 1;
            else r = m - 1;
        }
        return dp[eggs][floors] = best;
    }
    const result = dfs(k, n);
    return show("COMPLETE", k === 1 ? "One egg requires a linear scan." : "Minimum guaranteed moves · " + result,
        () => ({ rows: [["Eggs", [k]], ["Floors", [n]], ["Moves", [result], ["emerald"]]] }), result);
}

export default {
    id: 887, title, stageOnly: true,
    subtitle: "Memoize each egg and floor count. Binary search for the smallest worst-case cost.",
    fields: [
        { key: "k", type: "number", label: "Eggs", placeholder: "2" },
        { key: "n", type: "number", label: "Floors", placeholder: "6" }
    ],
    presets: [
        { name: "Two eggs", input: {"k":2,"n":6} },
        { name: "Three eggs", input: {"k":3,"n":14} },
        { name: "Linear search", input: {"k":1,"n":8} }
    ],
    randomInput() {
        return { k: 2 + roll(3), n: 3 + roll(14) };
    },
    code: `class Solution {
    int dfs(int k, int n, vector<vector<int>>& dp)
    {
        if (n < 2)
            return n;

        if (k == 1)
            return n;

        if (dp[k][n] != -1)
            return dp[k][n];

        int ans = 1e6;
        int l = 1;
        int r = n;
        int v = 0;

        while (l <= r)
        {
            int m = l + (r - l) / 2;
            int left = dfs(k - 1, m - 1, dp);
            int right = dfs(k, n - m, dp);
            v = max(left, right) + 1;

            if (left < right)
                l = m + 1;
            else
                r = m - 1;

            ans = min(ans, v);
        }

        return dp[k][n] = ans;
    }

public:
    int superEggDrop(int k, int n) {
        vector<vector<int>> dp(k + 1, vector<int>(n + 1, -1));
        return dfs(k, n, dp);
    }
};`.split("\n"),
    trace
};
