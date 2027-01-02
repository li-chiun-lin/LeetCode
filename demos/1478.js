import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1478. Allocate Mailboxes";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ houses, k }) {
    const show = playback(), a = [...houses].sort((x, y) => x - y);
    const n = a.length, inf = 1e6;
    if (k < 1 || k > n) throw Error("Choose one to as many mailboxes as houses.");
    const cost = a.map(() => Array(n).fill(0));
    const dp = a.map(() => Array(k + 1).fill(-1));
    function street(i, j) {
        return ["Houses", a, a.map((_, p) => p === Math.floor((i + j) / 2) ? "brass" :
            p >= i && p <= j ? "teal" : "neutral")];
    }
    for (let i = 0; i < n; i++) {
        for (let j = i; j < n; j++) {
            const median = a[Math.floor((i + j) / 2)];
            for (let p = i; p <= j; p++) cost[i][j] += Math.abs(median - a[p]);
            show("MEDIAN", "Mailbox at " + median + " costs " + cost[i][j] + " in this interval.",
                [street(i, j), ["End", a.slice(i, j + 1)], ["Cost", cost[i].slice(i, j + 1)]]);
        }
    }
    function dfs(i, boxes) {
        if (i === n && !boxes) return 0;
        if (i === n || !boxes) return inf;
        if (dp[i][boxes] !== -1) return dp[i][boxes];
        let best = inf;
        for (let j = i; j < n; j++) {
            const tail = dfs(j + 1, boxes - 1);
            best = Math.min(best, cost[i][j] + tail);
            show("SPLIT", tail === inf ? "The suffix cannot use exactly the remaining boxes." :
                cost[i][j] + " + " + tail + " = " + (cost[i][j] + tail), [
                street(i, j), ["Boxes", [boxes]], ["Suffix", [tail === inf ? "∞" : tail]],
                ["Best", [best === inf ? "∞" : best], ["teal"]]
            ]);
        }
        return dp[i][boxes] = best;
    }
    const result = dfs(0, k);
    return show("COMPLETE", "Minimum distance with " + k + " mailboxes = " + result,
        [["Houses", a], ["Boxes", [k]], ["Distance", [result], ["emerald"]]], result);
}

export default {
    id: 1478, title, stageOnly: true,
    subtitle: "Price every interval at its median, then memoize the best split for each suffix.",
    fields: [
        {"key":"houses","type":"array","label":"House positions","placeholder":"1,4,8,10,20"},
        {"key":"k","type":"number","label":"Mailboxes","placeholder":"3"}
    ],
    presets: [
        {"name":"Three boxes","input":{"houses":[1,4,8,10,20],"k":3}},
        {"name":"Lower median","input":{"houses":[9,2,4,11],"k":1}},
        {"name":"One per house","input":{"houses":[6,2,8],"k":3}}
    ],
    randomInput() {
        const houses = Array.from({ length: 5 }, (_, i) => 1 + 5 * i + roll(5));
        return { houses, k: 1 + roll(5) };
    },
    code: `class Solution {
public:
    int minDistance(vector<int>& houses, int k) {
        int n = size(houses);
        int inf = 1e6;
        vector<vector<int>> dp(n, vector<int>(k + 1, -1));
        vector<vector<int>> cost(n, vector<int>(n));

        function<int(int, int)> dfs = [&](int i, int k)
        {
            if (i == n && k == 0)
                return 0;

            if (i == n || k == 0)
                return inf;

            if (dp[i][k] != -1)
                return dp[i][k];

            int ans = inf;

            for (int j = i; j < n; ++j)
                ans = min(ans, cost[i][j] + dfs(j + 1, k - 1));

            return dp[i][k] = ans;
        };

        sort(begin(houses), end(houses));

        for (int i = 0; i < n; ++i)
            for (int j = i; j < n; ++j)
            {
                int m = houses[(i + j) / 2];

                for (int k = i; k <= j; ++k)
                    cost[i][j] += abs(m - houses[k]);
            }

        return dfs(0, k);
    }
};`.split("\n"),
    trace
};
