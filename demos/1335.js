import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1335. Minimum Difficulty of a Job Schedule";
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
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ jobDifficulty, d }) {
    const show = playback(), n = jobDifficulty.length, inf = 1000000007;
    if (!Number.isInteger(d) || d < 1) throw Error("Enter a positive day count.");
    if (n < d) return show("IMPOSSIBLE", "Each day needs a job · return −1.", () => ({
        caption: "Schedule capacity", rows: [["Jobs", [n]], ["Days", [d], "crimson"]]
    }), -1);
    const dp = Array(n + 1).fill(inf);
    dp[n] = 0;
    let x = 0, i = 0, j = -1, m = 0;
    const cost = v => v === inf ? "∞" : v;
    function build() {
        const start = Math.max(0, Math.min(j - 4, n - 6));
        const ids = dp.slice(start, start + 7).map((_, k) => start + k);
        return { caption: "Days left · " + x, rows: [
            ["Index", ids, "indigo"],
            ["Jobs", ids.map(k => jobDifficulty[k] ?? "end"), ids.map(k => k >= i && k <= j ? "brass" : "neutral")],
            ["Suffix DP", ids.map(k => cost(dp[k])), ids.map(k => k === i ? "emerald" : k === j + 1 ? "teal" : "neutral")],
            ["Best", ["dp[" + i + "]", cost(dp[i])], "emerald"]
        ] };
    }
    show("BASE", "Only the empty suffix costs zero with no days.", build);
    for (x = 1; x <= d; x++) {
        for (i = 0; i <= n - x; i++) {
            m = 0;
            dp[i] = inf;
            for (j = i; j <= n - x; j++) {
                m = Math.max(m, jobDifficulty[j]);
                dp[i] = Math.min(dp[i], m + dp[j + 1]);
                show("SPLIT", "Jobs " + i + "–" + j + " · peak " + m + " + suffix " + cost(dp[j + 1]), build);
            }
        }
    }
    x = d;
    i = 0;
    j = -1;
    return show("COMPLETE", "Minimum difficulty across " + d + " days · " + dp[0], build, dp[0]);
}

export default {
    id: 1335, title, stageOnly: true,
    subtitle: "Grow the first day of each suffix. Combine its peak with the previous day count’s suffix cost.",
    fields: [
        { key: "jobDifficulty", type: "array", label: "Job difficulties" },
        { key: "d", type: "number", label: "Days" }
    ],
    presets: [
        { name: "Descending", input: { jobDifficulty: [6,5,4,3,2,1], d: 2 } },
        { name: "Too few jobs", input: { jobDifficulty: [9,9,9], d: 4 } },
        { name: "Separate peaks", input: { jobDifficulty: [7,1,7,1,7], d: 3 } }
    ],
    randomInput() {
        return { jobDifficulty: Array.from({ length: 6 }, () => roll(10)), d: 1 + roll(4) };
    },
    trace,
    code: `class Solution {
public:
    int minDifficulty(vector<int>& jobDifficulty, int d) {
        int n = jobDifficulty.size();
        int inf = 1e9 + 7;

        if (n < d)
            return -1;

        vector<int> dp(n + 1, inf);
        dp[n] = 0;

        for (int x = 1; x <= d; ++x)
        {
            for (int i = 0; i <= n - x; ++i)
            {
                int m = 0;
                dp[i] = inf;

                for (int j = i; j <= n - x; ++j)
                {
                    m = max(m, jobDifficulty[j]);
                    dp[i] = min(dp[i], m + dp[j + 1]);
                }
            }
        }

        return dp[0];
    }
};`.split("\n")
};
