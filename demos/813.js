import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "813. Largest Sum of Averages";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ nums, k }) {
    const n = nums.length, show = playback(), prefix = [0];
    if (!Number.isInteger(k) || k < 1 || k > n || nums.some(v => !Number.isInteger(v) || v <= 0))
        throw Error("Use positive integers and a group count from 1 to the array length.");
    const dp = Array.from({ length: n + 1 }, () => Array(k + 1).fill(-1));
    for (const v of nums) prefix.push(prefix.at(-1) + v);
    const fmt = x => Number(x.toFixed(4));
    function rows(i, j, groups, score) {
        const start = Math.max(i, j - 5);
        const values = nums.slice(start, start + 7);
        return [
            ["From " + start, values, values.map((_, t) => start + t < j ? "brass" : "teal")],
            ["Prefix", prefix.slice(start, start + values.length + 1)],
            ["State", ["i = " + i, "k = " + groups], ["indigo", "indigo"]],
            ["Best", [fmt(score)], ["emerald"]]
        ];
    }
    show("PREFIX", "Each prefix stores the sum before its index.", () => rows(0, 0, k, 0));
    function dfs(i, groups) {
        if (groups === 1) {
            const avg = (prefix[n] - prefix[i]) / (n - i);
            show("LAST GROUP", "Average the remaining " + (n - i) + " values.", () => rows(i, n, groups, avg));
            return avg;
        }
        if (dp[i][groups] !== -1) {
            show("MEMO HIT", "Reuse the best score for this suffix.", () => rows(i, i, groups, dp[i][groups]));
            return dp[i][groups];
        }
        let best = 0;
        for (let j = i + 1; j + groups <= prefix.length; j++) {
            const avg = (prefix[j] - prefix[i]) / (j - i);
            const rest = dfs(j, groups - 1);
            best = Math.max(best, avg + rest);
            show("SPLIT AT " + j, fmt(avg) + " + " + fmt(rest) + " ≈ " + fmt(avg + rest), () => rows(i, j, groups, best));
        }
        dp[i][groups] = best;
        return best;
    }
    const result = dfs(0, k);
    return show("COMPLETE", "Maximum score ≈ " + fmt(result), () => rows(0, 0, k, result), result);
}

export default {
    id: 813, title, stageOnly: true,
    subtitle: "Use prefix sums to score each first group and memoize the best remaining partition.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"9,1,2,3,9"},
        {"key":"k","type":"number","label":"Groups","placeholder":"3"}
    ],
    presets: [
        {"name":"High ends","input":{"nums":[9,1,2,3,9],"k":3}},
        {"name":"One group","input":{"nums":[1,2,5],"k":1}},
        {"name":"Every gap","input":{"nums":[2,7,3,6],"k":4}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => 1 + roll(9)), k: 2 + roll(3) };
    },
    code: `class Solution {
    double dfs(vector<int>& accu, int i, int k, vector<vector<double>>& dp)
    {
        if (k == 1)
            return ((double)accu.back() - accu[i]) / (accu.size() - 1 - i);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (dp[i][k] != -1)
            return dp[i][k];

        double ans = 0;

        for (int j = i + 1; j + k <= accu.size(); ++j)
        {
            double avg = ((double)accu[j] - accu[i]) / (j - i) + dfs(accu, j, k - 1, dp);
            ans = max(ans, avg);
        }

        return dp[i][k] = ans;
\x20\x20\x20\x20\x20\x20\x20\x20
    }

public:
    double largestSumOfAverages(vector<int>& nums, int k) {
        int n = nums.size();
        vector<vector<double>> dp(n + 1, vector<double>(k + 1, -1));
        vector<int> accu(n + 1);

        for (int i = 0; i < nums.size(); ++i)
            accu[i + 1] = accu[i] + nums[i];

        return dfs(accu, 0, k, dp);
    }
};`.split("\n"),
    trace
};
