import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill } from "../site/atelier_svg.js";

const title = "673. Number of Longest Increasing Subsequence";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {nums, i, j, dp, nu, m, indices}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const pitch = Math.min(110, (width - 48) / Math.max(1, nums.length));
    const x = k => mid + (k - (nums.length - 1) / 2) * pitch;
    pill(mid, 102, 350, "length ↑    ways ↓    m = " + m, "indigo");
    nums.forEach((v, k) => {
        const index = indices[k];
        const tone = index === i ? "brass" : index === j ? "indigo" : dp[k] === m ? "teal" : "neutral";
        const h = 30 + 65 * dp[k] / Math.max(m, ...dp);
        drawCard(svg, x(k) - pitch * .4, 227 - h, pitch * .8, h, TONES[tone].border, 2, TONES[tone].fill);
        pill(x(k), 212 - (h - 30) / 2, pitch * .77, dp[k], tone, 26);
        pill(x(k), 307, pitch - 4, nu[k], tone);
        pill(x(k), 262, pitch - 4, v, tone);
    });
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 673,
    title,
    subtitle: "Track the best length and number of ways ending at each index.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Integer sequence","type":"array","placeholder":"1,3,5,4,7"}
    ],
    presets: [
        {"name":"Two rises","input":{"nums":[1,3,5,4,7]}},
        {"name":"Plateau","input":{"nums":[2,2,2,2,2]}},
        {"name":"Late peak","input":{"nums":[5,3,1,2,4,6]}},
        {"name":"Singleton","input":{"nums":[9]}}
    ],
    randomInput() {
        return {nums: Array.from({length: 7}, () => roll(12) - 3)};
    },
    code: `class Solution {
public:
    int findNumberOfLIS(vector<int>& nums) {
        int n = nums.size();
        vector<int> dp(n, 1);
        vector<int> nu(n, 1);
        int m = 1;
        int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
        {
            for (int j = 0; j < i; ++j)
            {
                if (nums[i] > nums[j])
                {
                    if (dp[i] == dp[j] + 1)
                        nu[i] += nu[j];
                    else if (dp[i] < dp[j] + 1)
                    {
                        dp[i] = dp[j] + 1;
                        nu[i] = nu[j];
                    }
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            m = max(m, dp[i]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (dp[i] == m)
                c += nu[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        return c;
    }
};`.split("\n"),
    trace({nums}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        if (!Array.isArray(nums) || !nums.every(Number.isInteger)) throw Error("Supply an integer sequence.");
        const dp = nums.map(() => 1), nu = nums.map(() => 1);
        let m = 1, c = 0;
        function frame(phase, note, i, j) {
            if (truncated && phase !== "COMPLETE") return;
            const start = Math.max(0, Math.min(i - 2, nums.length - 5));
            const indices = nums.slice(start, start + 5).map((_, k) => start + k);
            if (j < start) indices[0] = j;
            const slice = a => indices.map(k => a[k]);
            show(phase, note, {nums:slice(nums), dp:slice(dp), nu:slice(nu), indices, i, j, m});
        }
        frame("SEED", "Each index starts with one path.", 0);
        for (let i = 1; i < nums.length; ++i) {
            for (let j = 0; j < i; ++j) {
                let action = "Skip";
                if (nums[i] > nums[j]) {
                    if (dp[i] === dp[j] + 1) {
                        nu[i] = (nu[i] + nu[j]) | 0;
                        action = "Add ways";
                    } else if (dp[i] < dp[j] + 1) {
                        dp[i] = dp[j] + 1;
                        nu[i] = nu[j];
                        action = "Extend";
                    }
                }
                if (!truncated) frame("COMPARE", action + " · j = " + j + " → i = " + i, i, j);
            }
            m = Math.max(m, dp[i]);
        }
        for (let i = 0; i < nums.length; ++i) {
            if (dp[i] === m) {
                c = (c + nu[i]) | 0;
                frame("COUNT", "Index " + i + " brings total to " + c, i);
            }
        }
        const result = c;
        frame("COMPLETE", c + " longest subsequences", nums.length - 1);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
