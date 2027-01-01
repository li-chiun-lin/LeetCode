import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "932. Beautiful Array";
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
                const top = 64, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw Error("Use a length from 1 to 1000.");
    const show = playback(), dp = Array(n + 1);
    function build(k) {
        const rows = [["Size", [k], ["brass"]]];
        if (k > 1) {
            rows.push(["Odd half", ["2x − 1   from dp[" + Math.ceil(k / 2) + "]"], ["teal"]],
                ["Even half", ["2x       from dp[" + Math.floor(k / 2) + "]"], ["indigo"]]);
        }
        for (let i = 0; i < Math.min(k, 16); i += 4) {
            const part = dp[k].slice(i, i + 4);
            rows.push(["Index " + i + "+", part, part.map(x => x % 2 ? "teal" : "indigo")]);
        }
        if (k > 16) rows.push(["More", [k - 16 + " remaining"]]);
        return { rows };
    }
    function dfs(k) {
        if (dp[k]) {
            show("REUSE", "Read dp[" + k + "] from the cache.", () => build(k));
            return;
        }
        if (k === 1) dp[k] = [1];
        else {
            const a = Math.ceil(k / 2), b = Math.floor(k / 2);
            show("SPLIT", "Build the larger or equal half first.", () => ({ rows: [
                ["Size", [k], ["brass"]], ["Children", [a, b], ["teal", "indigo"]]
            ] }));
            dfs(a);
            dfs(b);
            dp[k] = dp[a].map(x => 2 * x - 1).concat(dp[b].map(x => 2 * x));
        }
        show("STORE", "Cache the permutation for size " + k + ".", () => build(k));
    }
    dfs(n);
    return show("COMPLETE", "Return dp[" + n + "] in construction order.", () => build(n), dp[n]);
}

export default {
    id: 932, title, stageOnly: true,
    subtitle: "Memoize each size and concatenate the odd and even transformations.",
    fields: [
        {"key":"n","type":"number","label":"Array length","placeholder":"5"}
    ],
    presets: [
        {"name":"Odd length","input":{"n":5}},
        {"name":"Equal halves","input":{"n":8}},
        {"name":"Base case","input":{"n":1}}
    ],
    randomInput() {
        return { n: 3 + roll(10) };
    },
    code: `class Solution {
public:
    vector<int> beautifulArray(int n) {
        vector<vector<int>> dp(n + 1);

        function<void (int)> dfs = [&](int n)
        {
            if (dp[n].size())
                return ;

            if (n == 1)
                dp[n] = {1};
            else
            {
                dfs((n + 1) / 2);
                dfs(n / 2);

                dp[n] = vector<int>(n);
                int t = 0;

                for (int x : dp[(n + 1) / 2])
                    dp[n][t ++] = 2 * x - 1;

                for (int x : dp[n / 2])
                    dp[n][t ++] = 2 * x;
            }
        };

        dfs(n);

        return dp[n];
    }
};`.split("\n"),
    trace
};
