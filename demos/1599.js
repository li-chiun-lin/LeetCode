import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1599. Maximum Profit of Operating a Centennial Wheel";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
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

function trace({ customers, boardingCost, runningCost }) {
    const show = playback();
    let waiting = 0, profit = 0, peak = 0, best = -1, boarded = 0;
    const profits = [];
    const build = () => [
        ["Arrivals", customers, customers.map((_, i) => i === profits.length - 1 ? "brass" : "neutral")],
        ["Seats", [1, 2, 3, 4].map(x => x <= boarded ? "Full" : "-"),
            [1, 2, 3, 4].map(x => x <= boarded ? "teal" : "neutral")],
        ["Waiting", [waiting]],
        ["Profit", profits, profits.map((p, i) => i + 1 === best ? "emerald" : p <= 0 ? "crimson" : "neutral")],
        ["Best", [best], ["emerald"]]
    ];
    function rotate() {
        boarded = Math.min(4, waiting);
        waiting -= boarded;
        profit += boardingCost * boarded - runningCost;
        profits.push(profit);
        if (profit > peak) {
            peak = profit;
            best = profits.length;
        }
        show("TURN " + profits.length, boarded + " x " + boardingCost + " - " + runningCost +
            " = " + (boarded * boardingCost - runningCost) + " this turn.", build);
    }
    for (const count of customers) {
        waiting += count;
        rotate();
    }
    while (waiting) rotate();
    return show("COMPLETE", best < 0 ? "No positive profit." : "First peak at rotation " + best, build, best);
}

export default {
    id: 1599, title, stageOnly: true,
    subtitle: "Board up to four people per rotation. Keep the first rotation with the highest positive profit.",
    fields: [
        {"key":"customers","type":"array","label":"Arrivals","placeholder":"8,3"},
        {"key":"boardingCost","type":"number","label":"Fare per rider","placeholder":"5"},
        {"key":"runningCost","type":"number","label":"Cost per rotation","placeholder":"6"}
    ],
    presets: [
        {"name":"Waiting line","input":{"customers":[8,3],"boardingCost":5,"runningCost":6}},
        {"name":"Break even","input":{"customers":[4,4],"boardingCost":2,"runningCost":8}},
        {"name":"Equal peaks","input":{"customers":[4,2],"boardingCost":3,"runningCost":6}}
    ],
    randomInput() {
        return { customers: Array.from({ length: 5 }, () => roll(10)),
            boardingCost: 1 + roll(6), runningCost: 2 + roll(11) };
    },
    code: `class Solution {
public:
    int minOperationsMaxProfit(vector<int>& customers, int boardingCost, int runningCost) {
        int n = customers.size();
        int waiting = 0;
        int boarding = 0;
        int profit = 0;
        int max_profit = 0;
        int max_profit_at = -1;
        int i = 0;

        while (i < n)
        {
            // new customers arrive.
            waiting += customers[i];

            // at most board 4 customers at a time.
            boarding = min(4, waiting);
            waiting -= boarding;
            // accumulate the profit.
            profit += (boardingCost * boarding) - runningCost;

            ++ i;

            // update the max profit.
            if (max_profit < profit)
            {
                max_profit = profit;
                max_profit_at = i;
            }
        }

        // while there are customers awaiting.
        while (waiting)
        {
            boarding = min(4, waiting);
            waiting -= boarding;
            profit += (boardingCost * boarding) - runningCost;

            ++ i;

            if (max_profit < profit)
            {
                max_profit = profit;
                max_profit_at = i;
            }
        }

        return max_profit_at;
    }
};`.split("\n"),
    trace
};
