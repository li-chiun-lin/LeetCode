import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1449. Form Largest Integer With Digits That Add up to Target";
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

function trace({ cost, target }) {
    const show = playback();

    if (cost.length !== 9 || cost.some(c => !Number.isInteger(c) || c < 1) || !Number.isInteger(target) || target < 0)
        throw Error("Use nine positive integer costs and a nonnegative target.");
    const dp = cost.map(() => []);
    const digits = cost.map((_, i) => i + 1);
    const table = i => {
        const tones = digits.map((_, j) => i === j ? "brass" : "neutral");
        return [["Digit", digits, tones], ["Cost", cost, tones]];
    };
    function dfs(i, t) {
        if (t === 0) return "";
        if (i === cost.length) return "0";
        if (dp[i][t] !== undefined) return dp[i][t];
        const take = t >= cost[i] ? String(i + 1) + dfs(0, t - cost[i]) : "0";
        const skip = dfs(i + 1, t);
        const use = !take.endsWith("0") && (skip.endsWith("0") || take.length > skip.length);
        const best = use ? take : skip;
        dp[i][t] = best;
        const reason = best === "0" ? "No exact fit. A trailing zero marks failure." :
            use ? "Taking the digit gives the longest valid number." :
            take.endsWith("0") ? "Taking this digit fails." :
            take.length === skip.length ? "Equal lengths favor the larger first digit." : "Skipping gives more digits.";
        show(best === "0" ? "NO FIT" : use ? "TAKE" : "SKIP", reason, () => [
            ...table(i), ["Budget", [t]], ["Take", [take], [use ? "emerald" : "neutral"]],
            ["Skip", [skip], [use || best === "0" ? "neutral" : "emerald"]],
            ["Saved", [best], [best === "0" ? "brass" : "teal"]]
        ]);
        return best;
    }
    const result = dfs(0, target);
    return show("COMPLETE", result === "0" ? "No number fits the exact budget." : "Largest number at cost " + target + ".", () => [
        ...table(-1), ["Target", [target]], ["Number", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1449, title, stageOnly: true,
    subtitle: "Try taking a digit and restarting at 1, or skipping to the next digit. Prefer length, then the larger leading digit.",
    fields: [
        {"key":"cost","type":"array","label":"Costs for digits 1 through 9","placeholder":"4,3,2,5,6,7,2,5,5"},
        {"key":"target","type":"number","label":"Exact cost","placeholder":"9"}
    ],
    presets: [
        {"name":"Repeated digits","input":{"cost":[4,3,2,5,6,7,2,5,5],"target":9}},
        {"name":"Impossible","input":{"cost":[2,4,6,2,4,6,4,2,4],"target":5}},
        {"name":"Equal costs","input":{"cost":[3,3,3,3,3,3,3,3,3],"target":6}}
    ],
    randomInput() {
        return { cost: Array.from({ length: 9 }, () => 2 + roll(5)), target: 5 + roll(4) };
    },
    code: `class Solution {
    bool larger(string& s1, string& s2)
    {
        // if s1 is not okay,
        if (s1.back() == '0')
            return false;

        // if s2 is not okay
        if (s2.back() == '0')
            return true;

        return s1.size() > s2.size();
    }

public:
    string largestNumber(vector<int>& cost, int target) {
        int n = size(cost);
        vector<vector<string>> dp(n, vector<string>(target + 1, "-"));

        function<string(int, int)> dfs = [&](int i, int t)
        {
            // the okay case
            if (t == 0)
                return "";

            // the not okay case
            if (i == n)
                return "0";

            // momorized
            if (dp[i][t] != "-")
                return dp[i][t].c_str();

            auto take = t >= cost[i] ? to_string(i + 1) + dfs(0, t - cost[i]) : "0";
            auto dont = dfs(i + 1, t);

            return (dp[i][t] = larger(take, dont) ? take : dont).c_str();
        };

        return dfs(0, target);
    }
};`.split("\n"),
    trace
};
