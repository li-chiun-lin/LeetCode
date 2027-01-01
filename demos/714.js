import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "714. Best Time to Buy and Sell Stock with Transaction Fee";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function draw({ svg, width, mid, pill }, { prices, day, a, b, dfs, fee, active }) {
    const start = Math.max(0, Math.min(day - 3, prices.length - 8));
    const window = prices.slice(start, start + 8);
    const pitch = Math.min(92, (width - 56) / window.length);
    const peak = Math.max(...window);
    pill(mid, 93, 240, "Day " + day + "  ·  Fee " + fee, "indigo");
    window.forEach((price, i) => {
        const x = mid + (i - (window.length - 1) / 2) * pitch;
        const tone = start + i === day ? "brass" : "neutral";
        const h = 10 + 80 * price / peak;
        drawCard(svg, x - pitch * .28, 214 - h, pitch * .56, h, TONES[tone].border, 1, TONES[tone].fill, 5);
        pill(x, 238, pitch - 4, price, tone);
    });
    pill(mid * .54, 300, mid - 36, (dfs ? "Can buy " : "Sell ") + (a ?? "·"), active === 1 ? "brass" : "teal");
    pill(mid * 1.46, 300, mid - 36, (dfs ? "Holding " : "Buy ") + (b ?? "·"), active === 0 ? "brass" : "teal");
}

function memoized({ prices, fee }) {
    const show = playback(), n = prices.length;
    const dp = Array.from({ length: n + 1 }, () => [undefined, undefined]);
    dp[n] = [0, 0];
    // Explicit DFS frames keep long price histories off the JS call stack.
    const stack = [[0, 1, false]];
    let day = 0, active = 1;
    const snapshot = () => ({ prices, fee, day, active, dfs: true, a: dp[day][1], b: dp[day][0] });
    show("START", "Start on day 0 with permission to buy.", snapshot);
    let truncated = false;
    while (stack.length) {
        const [d, buy, ready] = stack.pop();
        if (d === n || dp[d][buy] || (truncated && dp[d][buy] === 0)) continue;
        if (!ready) {
            // Visit skip first, then trade. Reuse zero profits once playback fills.
            stack.push([d, buy, true], [d + 1, 1 - buy, false], [d + 1, buy, false]);
            continue;
        }
        day = d;
        active = buy;
        const skip = dp[d + 1][buy];
        const trade = buy ? -prices[d] + dp[d + 1][0] : prices[d] + dp[d + 1][1] - fee;
        dp[d][buy] = Math.max(skip, trade);
        if (!truncated) {
            const note = "max(" + skip + ", " + trade + ") = " + dp[d][buy];
            truncated = !show(buy ? "BUY OR SKIP" : "SELL OR SKIP", note, snapshot);
        }
    }
    return show("COMPLETE", "Maximum profit = " + dp[0][1], snapshot, dp[0][1]);
}

function forward({ prices, fee }) {
    const show = playback();
    let day = 0, sell = 0, buy = -prices[0];
    const snapshot = () => ({ prices, fee, day, a: sell, b: buy });
    show("INITIALIZE", "Buy at the first price or keep zero cash.", snapshot);
    for (let i = 1; i < prices.length; ++i) {
        day = i;
        sell = Math.max(sell, buy + prices[i] - fee);
        show("SELL", "Keep cash or sell and pay the fee.", snapshot);
        buy = Math.max(buy, sell - prices[i]);
        show("BUY", "Keep the share or buy using updated cash.", snapshot);
    }
    return show("COMPLETE", "Maximum profit = " + sell, snapshot, sell);
}

export default {
    id: 714, title, stageOnly: true,
    subtitle: "Compare future profit by trading state with a forward scan of cash and holdings.",
    fields: [
        {"key":"prices","label":"Daily prices","type":"array","placeholder":"1,3,2,8,4,9"},
        {"key":"fee","label":"Transaction fee","type":"number","placeholder":"2"}
    ],
    presets: [
        {"name":"Two sales","input":{"prices":[1,3,2,8,4,9],"fee":2}},
        {"name":"Fee absorbs gain","input":{"prices":[5,4,6],"fee":3}},
        {"name":"Free trades","input":{"prices":[3,7,2,8],"fee":0}}
    ],
    randomInput() {
        return { prices: Array.from({ length: 8 }, () => 1 + roll(15)), fee: roll(5) };
    },
    approaches: [{
        name: "C++ · Memoized DFS",
        subtitle: "Compare skipping with changing the holding state.",
        code: `class Solution {
public:
    int dfs(vector<int>& p, int f, int d, bool b, vector<vector<int>> &dp) {
        if (d >= p.size())
            return 0;

        if (dp[d][b])
            return dp[d][b];

        int r1 = dfs(p, f, d + 1, b, dp);
        int r2 = 0;

        if (b)
            r2 = -p[d] + dfs(p, f, d + 1, !b, dp);
        else
            r2 = p[d] + dfs(p, f, d + 1, !b, dp) - f;

        return dp[d][b] = max(r1, r2);
    }

    int maxProfit(vector<int>& prices, int fee) {
        int n = prices.size();
        vector<vector<int>> dp(n, vector<int>(2));

        return dfs(prices, fee, 0, true, dp);
    }
};`.split("\n"),
        trace: memoized
    }, {
        name: "C++ · Rolling profit",
        subtitle: "Update sell before buy each day.",
        code: `class Solution {
public:
    int maxProfit(vector<int>& prices, int fee) {
        int sell = 0;
        int buy = -prices[0];

        for (int i = 1; i < prices.size(); ++i)
        {
            sell = max(sell, buy + prices[i] - fee);
            buy = max(buy, sell - prices[i]);
        }

        return sell;
    }
};`.split("\n"),
        trace: forward
    }]
};
