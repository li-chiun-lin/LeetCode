import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1477. Find Two Non-overlapping Sub-arrays Each With Target Sum";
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

function trace({ arr, target }) {
    const show = playback();
    if (target <= 0 || arr.some(x => x <= 0)) throw Error("Use positive values and target.");
    const dp = Array(arr.length + 1).fill(Infinity);
    let sum = 0, left = 0, right = -1, ans = Infinity, update = Infinity;
    const display = x => x === Infinity ? "∞" : x;
    const build = () => [
        ["Array", arr, arr.map((_, i) => i >= left && i <= right ? "brass" : "neutral")],
        ["Sum", [sum + " / " + target], [sum === target ? "emerald" : "brass"]],
        ["Prefix", dp.map((_, i) => i)],
        ["Best len", dp.map(display), dp.map((_, i) => i === left ? "teal" : "neutral")],
        ["Pair", [display(ans)], ["emerald"]]
    ];
    for (right = 0; right < arr.length; right++) {
        sum += arr[right];
        show("EXPAND", "Include index " + right + ".", build);
        while (sum > target) {
            sum -= arr[left++];
            show("SHRINK", "Drop index " + (left - 1) + " from the window.", build);
        }
        if (sum === target) {
            const len = right - left + 1;
            if (dp[left] !== Infinity) ans = Math.min(ans, dp[left] + len);
            update = Math.min(update, len);
            show("MATCH", dp[left] === Infinity ? "No earlier disjoint match." :
                "Candidate length = " + dp[left] + " + " + len, build);
        }
        dp[right + 1] = update;
        show("PREFIX", "dp[" + (right + 1) + "] = " + display(update), build);
    }
    const result = ans === Infinity ? -1 : ans;
    return show("COMPLETE", result < 0 ? "No disjoint pair. Return −1." : "Minimum total length = " + result, build, result);
}

export default {
    id: 1477, title, stageOnly: true,
    subtitle: "Pair each target window with the shortest match ending before its left boundary.",
    fields: [
        {"key":"arr","type":"array","label":"Positive values","placeholder":"3,2,2,4,3"},
        {"key":"target","type":"number","label":"Target sum","placeholder":"3"}
    ],
    presets: [
        {"name":"Two singles","input":{"arr":[3,2,2,4,3],"target":3}},
        {"name":"Overlap only","input":{"arr":[1,1,1],"target":2}},
        {"name":"Shorter pair","input":{"arr":[1,1,1,3,3],"target":3}}
    ],
    randomInput() {
        const target = 2 + roll(5);
        return { arr: [target, 1, target - 1, 1 + roll(6), 1 + roll(4), 1 + roll(5)], target };
    },
    code: `class Solution {
public:
    int minSumOfLengths(vector<int>& arr, int target) {
        int n = arr.size();
        int sum = 0;
        vector<int> dp(n + 1, INT_MAX);
        int left = 0;
        int ans = INT_MAX;
        int update = INT_MAX;
        for (int right = 0; right < n; ++right)
        {
            sum += arr[right];
            while (sum > target)
                sum -= arr[left ++];
            if (sum == target)
            {
                int len = right - left + 1;
                if (dp[left] != INT_MAX)
                    ans = min(ans, dp[left] + len);
                update = min(update, len);
            }
            dp[right + 1] = update;
        }
        return ans == INT_MAX ? -1 : ans;
    }
};`.split("\n"),
    trace
};
