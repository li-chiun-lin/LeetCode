import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "983. Minimum Cost For Tickets";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

function trace({ days, costs }) {
    if (costs.length !== 3 || !costs.every(c => Number.isInteger(c) && c > 0))
        throw Error("Supply three positive ticket prices.");
    const show = playback(), travel = new Set(days), dp = Array(366).fill(0);
    const lengths = [1, 7, 30];
    function dfs(day) {
        if (day > 365) return 0;
        if (dp[day]) return dp[day];
        if (!travel.has(day)) return dp[day] = dfs(day + 1);
        const totals = lengths.map((length, i) => dfs(day + length) + costs[i]);
        dp[day] = Math.min(...totals);
        show("DAY " + day, "Add each fare to the cost after expiry.", () => [
            ["Pass", lengths.map(n => n + " day")],
            ["Fare", costs], ["Resume", lengths.map(n => day + n)],
            ["Future", totals.map((v, i) => v - costs[i])],
            ["Total", totals, totals.map(v => v === dp[day] ? "teal" : "neutral")]
        ]);
        return dp[day];
    }
    const result = dfs(1);
    return show("COMPLETE", "Non-travel days inherit the next day's cost.", () => [
        ["Travel", days.slice(0, 8)], ["Memo", days.slice(0, 8).map(d => dp[d])],
        ["Minimum", [result], ["emerald"]]
    ], result);
}

export default {
    id: 983, title, stageOnly: true,
    subtitle: "Memoize the remaining cost from each day and compare three pass lengths on travel days.",
    fields: [
        {"key":"days","type":"array","label":"Travel days","placeholder":"1,4,6,7,8,20"},
        {"key":"costs","type":"array","label":"Costs for 1, 7 and 30 days","placeholder":"2,7,15"}
    ],
    presets: [
        {"name":"Scattered trips","input":{"days":[1,4,6,7,8,20],"costs":[2,7,15]}},
        {"name":"Week pass","input":{"days":[3,4,5,6],"costs":[3,6,20]}},
        {"name":"Year end","input":{"days":[350,360,365],"costs":[5,9,10]}}
    ],
    randomInput() {
        return { days: Array.from({ length: 7 }, (_, i) => 1 + 4 * i + roll(4)), costs: [2, 5 + roll(4), 10 + roll(6)] };
    },
    code: `class Solution
{
private:
    int dfs(const set<int>& travelDays, const vector<int>& costs, int currentDay, vector<int>& dp)
    {
        if (currentDay > 365)
        {
            return 0;
        }

        if (dp[currentDay] != 0)
        {
            return dp[currentDay];
        }

        int minCost = INT_MAX;

        if (travelDays.count(currentDay))
        {
            // If traveling on the current day, consider all ticket options
            minCost = min(minCost, dfs(travelDays, costs, currentDay + 1, dp) + costs[0]);  // 1-day pass
            minCost = min(minCost, dfs(travelDays, costs, currentDay + 7, dp) + costs[1]);  // 7-day pass
            minCost = min(minCost, dfs(travelDays, costs, currentDay + 30, dp) + costs[2]); // 30-day pass
        }
        else
        {
            // If not traveling on the current day, skip to the next day
            minCost = dfs(travelDays, costs, currentDay + 1, dp);
        }

        dp[currentDay] = minCost;
        return minCost;
    }

public:
    int mincostTickets(vector<int>& days, vector<int>& costs)
    {
        set<int> travelDays(days.begin(), days.end()); // Days when travel occurs
        vector<int> dp(366, 0);                        // Memoization array for dynamic programming

        return dfs(travelDays, costs, 1, dp);          // Start DFS from day 1
    }
};`.split("\n"),
    trace
};
