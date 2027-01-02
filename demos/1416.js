import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1416. Restore The Array";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1416 · Restore array"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ s, k }) {
    const show = playback();
    if (!/^\d+$/.test(s) || !Number.isInteger(k) || k < 1 || k > 1e9) throw Error("Enter digits and a bound from 1 to 10⁹.");
    const n = s.length, dp = Array(n + 1).fill(0);
    dp[n] = 1;
    let i = n, j = n, v = 0;
    function build() {
        const start = Math.max(0, Math.min(i, n - 11));
        const cells = dp.slice(start, start + 12);
        return [
            ["Bound", [k]],
            ["Index", cells.map((_, p) => start + p)],
            ["Digits", cells.map((_, p) => s[start + p] ?? "∅"),
                cells.map((_, p) => p + start >= i && p + start < j ? (v > k ? "crimson" : "brass") : "neutral")],
            ["Ways", cells, cells.map((_, p) => p + start === i ? "emerald" : p + start === j ? "teal" : "neutral")]
        ];
    }
    show("BASE", "The empty suffix has one partition.", build);
    for (i = n - 1; i >= 0; --i) {
        v = 0;
        j = i + 1;
        if (s[i] === "0") {
            show("SKIP", "A number cannot start with zero.", build);
            continue;
        }
        for (; j <= n; ++j) {
            v = v * 10 + Number(s[j - 1]);
            if (v > k) {
                show("STOP", v + " exceeds " + k + ". Stop extending.", build);
                break;
            }
            dp[i] = (dp[i] + dp[j]) % 1000000007;
            show("EXTEND", "Take " + v + ". Add " + dp[j] + " ways from index " + j + ".", build);
        }
    }
    i = j = 0;
    return show("COMPLETE", "Ways from index 0 = " + dp[0], build, dp[0]);
}

export default {
    id: 1416, title, stageOnly: true,
    subtitle: "Count suffix partitions from right to left. Each legal first number contributes the ways to split the remaining digits.",
    fields: [
        {"key":"s","type":"text","label":"Digits","placeholder":"1317"},
        {"key":"k","type":"number","label":"Upper bound","placeholder":"2000"}
    ],
    presets: [
        {"name":"Many splits","input":{"s":"1317","k":2000}},
        {"name":"Leading zeros","input":{"s":"1000","k":10}},
        {"name":"Single block","input":{"s":"1000","k":10000}}
    ],
    randomInput() {
        return { s: String(10000 + roll(90000)), k: 10 + roll(200) };
    },
    code: `class Solution {
public:
    int numberOfArrays(string s, int k) {
        int n = s.size();
        int m = 1e9 + 7;
        vector<int> dp(n + 1);

        dp[n] = 1;

        for (int i = n - 1; i >= 0; --i)
        {
            if (s[i] == '0')
                continue;

            for (long long j = i + 1, v = 0; j <= n; ++j)
            {
                v = v * 10 + s[j - 1] - '0';

                if (v > k)
                    break;

                dp[i] = (dp[i] + dp[j]) % m;
            }
        }

        return dp[0];
    }
};`.split("\n"),
    trace
};
