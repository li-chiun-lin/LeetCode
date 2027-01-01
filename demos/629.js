import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "629. K Inverse Pairs Array";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 470, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 470 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 470 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ w, pill }, { rows, i, j, detail }) {
    const columns = rows[0].values.length;
    const pitch = Math.min(110, (w - 108) / columns);
    const x = c => w / 2 + 32 + (c - (columns - 1) / 2) * pitch;
    const label = x(0) - pitch / 2 - 33;
    pill(label, 105, 59, "i / j", "indigo");
    rows[0].values.forEach(({ col }, c) => pill(x(c), 105, pitch - 5, col, "indigo"));
    rows.forEach(({ row, values }, r) => {
        const y = 150 + r * 42;
        pill(label, y, 59, row, "indigo");
        values.forEach(({ col, value }, c) => {
            const tone = row === i && col === j ? "brass" :
                row === i - 1 && col === j - i ? "crimson" :
                (row === i && col === j - 1) || (row === i - 1 && col === j) ? "teal" : "neutral";
            pill(x(c), y, pitch - 5, value, tone);
        });
    });
    pill(w / 2, 370, w - 66, detail, "teal");
}

function trace({ n, k }) {
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(k) || k < 0) throw Error("Use n ≥ 1 and k ≥ 0.");
    const { show, finish } = playback();
    const M = 1000000007;
    const dp = Array.from({ length: n + 1 }, () => new Int32Array(k + 1));
    function frame(i, j, detail) {
        return () => {
            const rows = [];
            const start = Math.max(0, Math.min(j - 3, k - 4));
            for (let row = Math.max(1, i - 4); row <= Math.min(n, Math.max(5, i)); row++) {
                const values = [];
                for (let col = start; col <= Math.min(k, start + 4); col++) {
                    values.push({ col, value: dp[row][col] });
                }
                rows.push({ row, values });
            }
            return { rows, i, j, detail };
        };
    }
    for (let i = 1; i <= n; i++) dp[i][0] = 1;
    show("SEED", "One sorted order for each size.", frame(1, 0, "dp[i][0] = 1"));
    for (let i = 2; i <= n; i++) {
        const len = Math.min(k, i * (i - 1) / 2);
        for (let j = 1; j <= len; j++) {
            const prev = dp[i - 1][j];
            const val = j >= i ? (prev + M - dp[i - 1][j - i]) % M : prev;
            dp[i][j] = (dp[i][j - 1] + val) % M;
            show(j >= i ? "SLIDE" : "EXTEND", "dp[" + i + "][" + j + "] = " + dp[i][j],
                frame(i, j, dp[i][j - 1] + " + " + prev + (j >= i ? " − " + dp[i - 1][j - i] : "")));
        }
    }
    return finish(dp[n][k], "Return " + dp[n][k], frame(n, k, "Modulo " + M));
}

export default {
    id: 629, title, stageOnly: true,
    subtitle: "Fill each row using the previous prefix, adding the entering count and subtracting the expired count.",
    fields: [
        {"key":"n","type":"number","label":"Size","placeholder":"5"},
        {"key":"k","type":"number","label":"Inverse pairs","placeholder":"5"}
    ],
    presets: [
        {"name":"Sliding sum","input":{"n":5,"k":5}},
        {"name":"No inversions","input":{"n":4,"k":0}},
        {"name":"Unreachable","input":{"n":3,"k":4}},
        {"name":"One element","input":{"n":1,"k":0}}
    ],
    randomInput() {
        return { n: 1 + roll(8), k: roll(10) };
    },
    code: `class Solution {
public:
    int kInversePairs(int n, int k) {
        int M = 1e9 + 7;
        vector<vector<int>> dp(n + 1, vector<int>(k + 1));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i <= n; ++i)
            dp[i][0] = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 2; i <= n; i++)\x20
        {
            int len = min(k, i * (i - 1) / 2);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 1; j <= len; j++)\x20
            {
                int val = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (j >= i)
                    val = (dp[i - 1][j] + M - dp[i - 1][j - i]) % M;
                else
                    val = dp[i - 1][j];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                dp[i][j] = (dp[i][j - 1] + val) % M;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp[n][k];
    }
};`.split("\n"),
    trace
};
