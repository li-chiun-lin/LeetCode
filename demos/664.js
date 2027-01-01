import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "664. Strange Printer", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Interval costs", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((rows, cols, cell) => {
                    const dx = Math.min(86, (width - 36) / cols);
                    const dy = Math.min(52, 274 / rows);
                    for (let i = 0; i < rows; i++) {
                        for (let j = 0; j < cols; j++) {
                            const entry = cell(i, j);
                            if (entry) pill(width / 2 + (j - (cols - 1) / 2) * dx,
                                254 + (i - (rows - 1) / 2) * dy, dx - 4, ...entry, dy - 5);
                        }
                    }
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 664,
    title: "664. Strange Printer",
    subtitle: "Minimize over every split, then subtract one turn when the endpoints match.",
    stageOnly: true,
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"aba"}
    ],
    presets: [
        {"name":"Matching ends","input":{"s":"aba"}},
        {"name":"Repeated blocks","input":{"s":"aaabbb"}},
        {"name":"Nested","input":{"s":"abcba"}},
        {"name":"Single letter","input":{"s":"z"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 6 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    int strangePrinter(string s) {
        int n = s.size();
        vector<vector<int>> dp(n, vector<int>(n, INT_MAX));

        for (int i = 0; i < n; ++i)
            dp[i][i] = 1;

        for (int i = n - 1; i >= 0; --i)
        {
            for (int j = i + 1; j < n; ++j)
            {
                for (int k = i; k < j; ++k)
                    dp[i][j] = min(dp[i][j], dp[i][k] + dp[k + 1][j]);

                if (s[i] == s[j])
                    -- dp[i][j];
            }
        }

        return dp[0][n - 1];
    }
};`.split("\n"),
    trace({ s }) {
        const player = playback();
        const { show, finish } = player;
        const n = s.length;
        const dp = Array.from({ length: n }, () => Array(n).fill(Infinity));
        for (let i = 0; i < n; ++i) dp[i][i] = 1;
        function frame(phase, note, i, j, k) {
            if (player.capped && phase !== "COMPLETE") return;
            const top = Math.max(0, Math.min(n-7, i-1)), left = Math.max(0, j-6);
            const table = dp.slice(top, top+7).map(r => r.slice(left, left+7));
            show(phase, note, n ? "dp[" + i + "][" + j + "]    " + s[i] + " … " + s[j] : "Empty interval", grid => {
                grid(table.length+1, (table[0]?.length || 0)+1, (r,c) => {
                    const a = top+r-1, b = left+c-1;
                    if (!r && !c) return ["i/j", "neutral"];
                    if (!r) return [s[b] + b, b === j ? "brass" : "indigo"];
                    if (!c) return [s[a] + a, a === i ? "brass" : "indigo"];
                    if (a > b) return;
                    const v = table[r-1][c-1];
                    const part = a === i && b === k || a === k+1 && b === j;
                    return [v === Infinity ? "∞" : v, a === i && b === j ? "brass" : part ? "teal" : "neutral"];
                });
            });
        }
        frame("SEED", "Each single character takes one turn.", 0, 0);
        for (let i = n-1; i >= 0; --i) {
            for (let j = i+1; j < n; ++j) {
                for (let k = i; k < j; ++k) {
                    const a = dp[i][k], b = dp[k+1][j];
                    dp[i][j] = Math.min(dp[i][j], a+b);
                    if (!player.capped) frame("SPLIT", "k = " + k + "   ·   " + a + " + " + b + "   ·   best = " + dp[i][j], i,j,k);
                }
                if (s[i] === s[j]) {
                    --dp[i][j];
                    frame("MERGE", "Matching ends save one turn.", i,j);
                }
            }
        }
        const result = n ? dp[0][n-1] : 0;
        frame("COMPLETE", "Minimum turns = " + result, 0,n-1);
        return finish(result);
    }
};
