import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1621. Number of Sets of K Non-Overlapping Line Segments";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1621 Segment sets" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ n, k }) {
    if (!Number.isInteger(n) || n < 2 || n > 1000 || !Number.isInteger(k) || k < 0 || k >= n)
        throw Error("Use 2 to 1000 points and fewer segments than points.");
    const show = playback(), memo = new Map();
    const points = Array.from({ length: n }, (_, i) => i);
    function dfs(i, left, cont) {
        if (!left) return 1;
        if (i === n) return 0;
        const key = [i, left, cont].join(",");
        if (memo.has(key)) return memo.get(key);
        const skip = dfs(i + 1, left, cont);
        const take = cont ? dfs(i + 1, left, 0) : dfs(i, left - 1, 1);
        const ways = (skip + take) % 1000000007;
        memo.set(key, ways);
        show("MEMOIZE", cont ? "Start here or skip this point." : "Close here or extend the segment.", () => [
            ["Point", points, points.map(p => p === i ? "brass" : p < i ? "neutral" : "teal")],
            ["State", [left + " left", cont ? "free" : "open"]],
            [cont ? "Skip" : "Extend", [skip], ["teal"]],
            [cont ? "Start" : "Close", [take], ["brass"]],
            ["Ways", [ways], ["emerald"]]
        ]);
        return ways;
    }
    const result = dfs(0, k, 1);
    return show("COMPLETE", "Total ways = " + result, () => [
        ["Points", [n]], ["Segments", [k]], ["Cached", [memo.size]], ["Ways", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1621, title, stageOnly: true,
    subtitle: "Memoize the point, segments left and whether a new segment can start. Closing keeps the current endpoint available.",
    fields: [
        {"key":"n","type":"number","label":"Points","placeholder":"4"},
        {"key":"k","type":"number","label":"Segments","placeholder":"2"}
    ],
    presets: [
        {"name":"Shared endpoints","input":{"n":4,"k":2}},
        {"name":"Single segment","input":{"n":5,"k":1}},
        {"name":"Fully packed","input":{"n":5,"k":4}}
    ],
    randomInput() {
        const n = 3 + roll(4);
        return { n, k: 1 + roll(n - 1) };
    },
    code: `class Solution {
public:
    int numberOfSets(int n, int k) {
        vector<vector<vector<int>>> dp(n,
            vector<vector<int>>(k + 1,
            vector<int>(2, -1)));
        int mod = 1e9 + 7;

        function<int(int, int, int)> dfs = [&](int i, int k, int cont) -> int
        {
            if (k == 0)
                return 1;

            if (i == n)
                return 0;

            if (dp[i][k][cont] != -1)
                return dp[i][k][cont];

            int ans = dfs(i + 1, k, cont);

            if (cont)
                ans += dfs(i + 1, k, 0);
            else
                ans += dfs(i, k - 1, 1);

            return dp[i][k][cont] = ans % mod;
        };

        return dfs(0, k, 1);
    }
};`.split("\n"),
    trace
};
