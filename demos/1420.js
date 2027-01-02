import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1420. Build Array Where You Can Find The Maximum Exactly K Comparisons";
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
                }, "1420 · Search cost"));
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

function trace({ n, m, k }) {
    const show = playback();
    if (![n, m, k].every(Number.isInteger) || n < 1 || n > 50 || m < 1 || m > 100 || k < 0 || k > 50)
        throw Error("Use n from 1–50, m from 1–100 and k from 0–50.");
    const mod = 1000000007;
    const dp = Array.from({ length: n + 1 }, () =>
        Array.from({ length: m + 1 }, () => Array(Math.max(2, k + 1)).fill(0)));
    const maxima = Array.from({ length: m }, (_, p) => p + 1);
    for (const j of maxima) dp[1][j][1] = 1;
    let length = 1, active = 0, cost = 1, ans = 0;
    const build = () => [
        ["Length", [length + " / " + n, "goal " + k]],
        ["Max", maxima, maxima.map(j => j === active ? "brass" : "neutral")],
        ...Array.from({ length: k }, (_, p) => ["Cost " + (p + 1),
            maxima.map(j => dp[length][j][p + 1]),
            maxima.map(j => p + 1 !== cost ? "neutral" : j === active ? "brass" : "teal")]),
        ["Sum", [ans], ["emerald"]]
    ];
    if (!k) return show("COMPLETE", "The first value always costs one.", build, 0);
    show("SEED", "Each singleton has cost one.", build);
    for (length = 1; length <= n; ++length) {
        const prev = dp[length - 1];
        for (const j of maxima) {
            active = j;
            for (cost = 1; cost <= k; ++cost) {
                // At most 100 × (mod − 1), safely below 2^53.
                const keep = prev[j][cost] * j % mod;
                let sum = keep;
                for (let x = 1; x < j; ++x)
                    sum = (sum + prev[x][cost - 1]) % mod;
                const row = dp[length][j];
                row[cost] = (row[cost] + sum) % mod;
                if (length > 1) show("EXTEND", "Keep max " + keep + " + new record " + ((sum - keep + mod) % mod) + " = " + row[cost] + " (mod M)", build);
            }
        }
    }
    length = n;
    cost = k;
    for (const j of maxima) {
        active = j;
        ans = (ans + dp[n][j][k]) % mod;
        show("SUM", "Add " + dp[n][j][k] + " arrays with maximum " + j + ".", build);
    }
    active = 0;
    return show("COMPLETE", "Arrays with cost " + k + " = " + ans, build, ans);
}

export default {
    id: 1420, title, stageOnly: true,
    subtitle: "Group arrays by length, maximum and cost. Append a value within the maximum or set a new record.",
    fields: [
        {"key":"n","type":"number","label":"Length","placeholder":"3"},
        {"key":"m","type":"number","label":"Largest allowed value","placeholder":"4"},
        {"key":"k","type":"number","label":"Search cost","placeholder":"2"}
    ],
    presets: [
        {"name":"Two records","input":{"n":3,"m":4,"k":2}},
        {"name":"One record","input":{"n":2,"m":3,"k":1}},
        {"name":"Too few values","input":{"n":4,"m":2,"k":3}}
    ],
    randomInput() {
        return { n: 2 + roll(3), m: 2 + roll(3), k: 1 + roll(3) };
    },
    code: `class Solution {
public:
    int numOfArrays(int n, int m, int k) {
        int mod = 1e9 + 7;
        vector<vector<vector<long long>>> dp(n + 1,
            vector<vector<long long>>(m + 1,
            vector<long long>(k + 1)));

        for (int j = 1; j <= m; ++j)
            dp[1][j][1] = 1;

        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j)
                for (int c = 1; c <= k; ++c)
                {
                    long long sum = dp[i - 1][j][c] * j % mod;

                    for (int x = 1; x < j; ++x)
                        sum = (sum + dp[i - 1][x][c - 1]) % mod;

                    dp[i][j][c] = (dp[i][j][c] + sum) % mod;
                }

        long long ans = 0;

        for (int j = 1; j <= m; ++j)
            ans = (ans + dp[n][j][k]) % mod;

        return ans;
    }
};`.split("\n"),
    trace
};
