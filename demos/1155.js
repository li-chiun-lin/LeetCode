import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1155. Number of Dice Rolls With Target Sum";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ n, k, target }) {
    if (![n, k, target].every(v => Number.isInteger(v) && v > 0) || n > 30 || k > 30 || target > 1000)
        throw Error("Use 1–30 dice and faces, and a target from 1 to 1000.");
    const show = playback(), path = [];
    const dp = Array.from({ length: n + 1 }, () => Array(target + 1).fill(-1));
    function frame(i, acc, count) {
        return [
            [path.length > 6 ? "Last 6" : "Rolls", path.slice(-6), Array(6).fill("brass")],
            ["Dice", [i + " / " + n, k + " faces"], ["indigo","neutral"]],
            ["Sum", [acc, "Goal " + target], ["teal","indigo"]],
            ["Ways", [count], ["emerald"]]
        ];
    }
    function dfs(i, acc) {
        if (i === n) {
            const hit = Number(acc === target);
            show(hit ? "HIT" : "MISS", hit ? "This sequence contributes one way." : "All dice used below the target.",
                () => frame(i, acc, hit));
            return hit;
        }
        if (dp[i][acc] !== -1) {
            show("REUSE", "Read the cached count for this state.", () => frame(i, acc, dp[i][acc]));
            return dp[i][acc];
        }
        let count = 0;
        const limit = Math.min(k, target - acc);
        for (let j = 1; j <= limit; j++) {
            path.push(j);
            const ways = dfs(i + 1, acc + j);
            path.pop();
            count = (count + ways) % 1000000007;
            show("ADD", "Face " + j + " contributes " + ways + " ways.", () => frame(i, acc, count));
        }
        dp[i][acc] = count;
        show("CACHE", "Save the count for (" + i + ", " + acc + ").", () => frame(i, acc, count));
        return count;
    }
    const result = dfs(0, 0);
    return show("COMPLETE", "Ways modulo 1,000,000,007 · " + result, () => frame(0, 0, result), result);
}

export default {
    id: 1155, title, stageOnly: true,
    subtitle: "Try each face that fits the remaining sum. Cache counts by dice used and running total.",
    fields: [
        {key: "n", type: "number", label: "Dice", placeholder: "2"},
        {key: "k", type: "number", label: "Faces", placeholder: "6"},
        {key: "target", type: "number", label: "Target sum", placeholder: "7"}
    ],
    presets: [
        {name: "Lucky seven", input: {n: 2, k: 6, target: 7}},
        {name: "Shared states", input: {n: 3, k: 3, target: 5}},
        {name: "Unreachable", input: {n: 2, k: 3, target: 8}},
        {name: "One die", input: {n: 1, k: 6, target: 3}}
    ],
    randomInput() {
        const n = 1 + roll(4), k = 2 + roll(5);
        return { n, k, target: 1 + roll(n * k) };
    },
    code: `class Solution {
    int mod = 1e9 + 7;

    int dfs(int k, int i, int acc, vector<vector<int>>& dp)
    {
        int n = dp.size() - 1;
        int t = dp[0].size() - 1;

        if (i == n)
            return acc == t;

        if (dp[i][acc] != -1)
            return dp[i][acc];

        int cnt = 0;
        int lim = min(k, t - acc);

        for (int j = 1; j <= lim; ++j)
            cnt = (cnt + dfs(k, i + 1, acc + j, dp)) % mod;

        return dp[i][acc] = cnt;
    }
public:
    int numRollsToTarget(int n, int k, int target) {
        vector<vector<int>> dp(n + 1, vector<int>(target + 1, -1));

        return dfs(k, 0, 0, dp);
    }
};`.split("\n"),
    trace
};
