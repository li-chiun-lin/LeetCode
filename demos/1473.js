import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1473. Paint House III";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ houses, cost, m, n, target }) {
    const show = playback();
    if (typeof cost === "string") cost = JSON.parse(cost);
    if (houses.length !== m || cost.length !== m || cost.some(row => row.length !== n) ||
        houses.some(x => x < 0 || x > n)) throw Error("Check house colors and matrix dimensions.");
    const FAIL = 10000001, dp = new Map();
    const display = x => x >= FAIL ? "∞" : x;
    function dfs(i, groups, color) {
        if (i === m) return groups === target ? 0 : FAIL;
        if (groups > target) return FAIL;
        const key = [i, color, groups].join(",");
        let best = FAIL;
        const build = () => [
            ["Houses", houses.map(x => x || "·"), houses.map((_, p) => p === i ? "brass" : "neutral")],
            ["House i", [i]], ["Previous", [color || "—"]],
            ["Groups", [groups + " / " + target]],
            ["Costs", houses[i] ? ["fixed"] : cost[i]],
            ["Best", [display(best)], ["emerald"]], ["Cached", [dp.size]]
        ];
        if (dp.get(key)) {
            best = dp.get(key);
            show("MEMO HIT", "Reuse cost for (" + key + ").", build);
            return best;
        }
        show("SEARCH", "Find remaining cost from house " + i + ".", build);
        if (houses[i]) {
            best = dfs(i + 1, groups + Number(houses[i] !== color), houses[i]);
            show("FIXED", "Keep color " + houses[i] + " at no charge.", build);
        } else {
            for (let j = 1; j <= n; j++) {
                const tail = dfs(i + 1, groups + Number(j !== color), j);
                const price = cost[i][j - 1];
                best = Math.min(best, tail + price);
                show("COLOR " + j, price + " + " + display(tail) + " → best " + display(best), build);
            }
        }
        dp.set(key, best);
        return best;
    }
    const answer = dfs(0, 0, 0);
    const result = answer === FAIL ? -1 : answer;
    return show("COMPLETE", result < 0 ? "No valid coloring." : "Minimum painting cost = " + result, () => [
        ["Houses", houses], ["Target", [target]], ["Result", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1473, title, stageOnly: true,
    subtitle: "Memoize remaining paint cost by house, previous color and neighborhood count.",
    fields: [
        {"key":"houses","type":"array","label":"Colors (0 for unpainted)","placeholder":"0,0,0,0,0"},
        {"key":"cost","type":"text","label":"Paint costs (JSON)","placeholder":"[[1,10],[10,1],[10,1],[1,10],[5,1]]"},
        {"key":"m","type":"number","label":"House count","placeholder":"5"},
        {"key":"n","type":"number","label":"Color count","placeholder":"2"},
        {"key":"target","type":"number","label":"Required neighborhoods","placeholder":"3"}
    ],
    presets: [
        {"name":"Five houses","input":{"houses":[0,0,0,0,0],"cost":"[[1,10],[10,1],[10,1],[1,10],[5,1]]","m":5,"n":2,"target":3}},
        {"name":"Fixed colors","input":{"houses":[0,2,1,0],"cost":"[[1,3],[2,4],[3,1],[4,2]]","m":4,"n":2,"target":2}},
        {"name":"Impossible","input":{"houses":[1,2,1],"cost":"[[1,2],[3,4],[1,1]]","m":3,"n":2,"target":1}}
    ],
    randomInput() {
        const houses = Array.from({ length: 4 }, () => roll(2) ? 0 : 1 + roll(2));
        const cost = houses.map(() => [1 + roll(8), 1 + roll(8)]);
        return { houses, cost: JSON.stringify(cost), m: 4, n: 2, target: 1 + roll(4) };
    },
    code: `class Solution {
    int FAIL = 10000001;
    int dfs(vector<int>& houses, vector<vector<int>>& cost, int target, int i, int neighbor, int color, vector<vector<vector<int>>> &dp)
    {
        if (i == houses.size())
            return neighbor == target ? 0 : FAIL;
        if (neighbor > target)
            return FAIL;
        if (dp[i][color][neighbor])
            return dp[i][color][neighbor];
        int ret = FAIL;
        if (houses[i])
        {
            ret = dfs(houses, cost, target, i + 1, neighbor + (houses[i] != color), houses[i], dp);
        }
        else
        {
            for (int j = 1; j <= cost[0].size(); ++j)
            {
                int r = dfs(houses, cost, target, i + 1, neighbor + (j != color), j, dp) + cost[i][j - 1];
                ret = min(ret, r);
            }
        }
        return dp[i][color][neighbor] = ret;
    }
public:
    int minCost(vector<int>& houses, vector<vector<int>>& cost, int m, int n, int target) {
        vector<vector<vector<int>>> dp(m, vector<vector<int>>(n + 1, vector<int>(target + 1)));
        int ret = dfs(houses, cost, target, 0, 0, 0, dp);
        return ret == FAIL ? -1 : ret;
    }
};`.split("\n"),
    trace
};
