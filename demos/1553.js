import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1553. Minimum Number of Days to Eat N Oranges";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 0 || n > 2e9) throw Error("Use a whole number up to two billion.");
    const dp = new Map(), path = [];
    function dfs(x) {
        path.push(x);
        let days, half, third;
        const build = () => [
            ["Calls", path],
            ["Keep ½", [half ?? "…"]], ["Keep ⅓", [third ?? "…"]],
            ["Days", [days], ["emerald"]],
            ["Cache", [...dp].slice(-6).map(([v, d]) => v + "→" + d)]
        ];
        if (x <= 1) {
            days = x;
            show("BASE", "Each remaining orange takes one day.", build);
        } else if (dp.has(x)) {
            days = dp.get(x);
            show("REUSE", "Read the saved cost for " + x + ".", build);
        } else {
            const a = dfs(Math.floor(x / 2));
            const b = dfs(Math.floor(x / 3));
            half = x % 2 + " + 1 + " + a;
            third = x % 3 + " + 1 + " + b;
            days = 1 + Math.min(x % 2 + a, x % 3 + b);
            dp.set(x, days);
            show("SAVE", "Compare singles + division + days left.", build);
        }
        path.pop();
        return days;
    }
    const result = dfs(n);
    return show("COMPLETE", "Minimum days: " + result, () => [
        ["Oranges", [n]], ["Days", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1553, title, stageOnly: true,
    subtitle: "Eat the remainder one at a time, then divide by two or three. Cache the cheaper route.",
    fields: [
        {"key":"n","type":"number","label":"Oranges","placeholder":"10"}
    ],
    presets: [
        {"name":"Ten oranges","input":{"n":10}},
        {"name":"Shared states","input":{"n":30}},
        {"name":"One orange","input":{"n":1}}
    ],
    randomInput() {
        return { n: 2 + roll(55) };
    },
    code: `class Solution {
public:
    int minDays(int n) {
        map<int, int> dp;

        function<int(int)> dfs = [&](int n) -> int
        {
            if (n <= 1)
                return n;

            if (dp.count(n))
                return dp[n];

            return dp[n] = 1 + min(n % 2 + dfs(n / 2), n % 3 + dfs(n / 3));
        };

        return dfs(n);
    }
};`.split("\n"),
    trace
};
