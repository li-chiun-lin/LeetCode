import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1269. Number of Ways to Stay in the Same Place After Some Steps";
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
                const height = 435;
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

function trace({ steps, arrLen }) {
    if (!Number.isInteger(steps) || steps < 1 || steps > 500 || !Number.isInteger(arrLen) || arrLen < 1 || arrLen > 1e6)
        throw Error("Use 1–500 steps and a length of 1–1000000.");
    const n = Math.min(Math.floor(steps / 2) + 1, arrLen);
    const dp = [Array(n + 2).fill(0), Array(n + 2).fill(0)], show = playback();
    let pre = 0, cur = 1;
    dp[pre][1] = 1;
    function frame(t) {
        const before = dp[cur].slice(1, 7), after = dp[pre].slice(1, 7);
        const buffer = pre;
        return (pill, width) => {
            pill(112, 33, 178, "Move " + t + " / " + steps, "indigo", 28);
            const count = Math.min(width === 420 ? 4 : 6, n), pitch = (width - 58) / count;
            pill(width / 2, 97, width - 68, "Previous · buffer " + (1 - buffer), "indigo", 28);
            for (let i = 0; i < count; i++) {
                const x = 29 + (i + .5) * pitch;
                pill(x, 142, pitch - 4, before[i], i < 2 ? "brass" : "neutral");
                pill(x, 188, pitch - 4, "i=" + i, "indigo", 26);
                pill(x, 232, pitch - 4, after[i], i ? "teal" : "emerald");
            }
            pill(width / 2, 280, width - 68, "Buffer " + buffer + " · showing " + count + " of " + n, "teal", 28);
            pill(width / 2, 328, width - 68, "Ways at 0 · " + after[0], "emerald");
        };
    }
    show("SEED", "One path starts at index 0.", frame(0));
    for (let t = 1; t <= steps; t++) {
        for (let i = 1; i <= n; i++)
            dp[cur][i] = (dp[pre][i] + dp[pre][i - 1] + dp[pre][i + 1]) % 1000000007;
        cur = pre;
        pre = 1 - cur;
        if (t <= 100) show("SWAP", "At 0, add stay and left moves modulo 10⁹ + 7.", frame(t));
    }
    return show("COMPLETE", "Return " + dp[pre][1] + " ways", frame(steps), dp[pre][1]);
}

export default {
    id: 1269, title, stageOnly: true,
    subtitle: "Add the previous left, center and right counts. Swap buffers after each move.",
    fields: [
        {"key":"steps","type":"number","label":"Steps","placeholder":"3"},
        {"key":"arrLen","type":"number","label":"Array length","placeholder":"2"}
    ],
    presets: [
        {"name":"Short array","input":{"steps":3,"arrLen":2}},
        {"name":"Wide array","input":{"steps":6,"arrLen":20}},
        {"name":"Stay only","input":{"steps":4,"arrLen":1}}
    ],
    randomInput() {
        return { steps: 1 + roll(12), arrLen: 1 + roll(8) };
    },
    code: `class Solution {
public:
    int numWays(int steps, int arrLen) {
        int n = min(steps / 2 + 1, arrLen);
        int mod = 1e9 + 7;
        vector<vector<long long>> dp(2, vector<long long>(n + 2));
        int cur = 1;
        int pre = 0;

        dp[pre][1] = 1;

        while (steps --)
        {
            for (int i = 1; i <= n; ++i)
                dp[cur][i] = (dp[pre][i] + dp[pre][i - 1] + dp[pre][i + 1]) % mod;

            cur = pre;
            pre = 1 - cur;
        }

        return dp[pre][1];
    }
};`.split("\n"),
    trace
};
