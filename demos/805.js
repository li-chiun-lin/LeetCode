import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "805. Split Array With Same Average";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ nums }) {
    const n = nums.length, m = Math.floor(n / 2);
    if (!n || n > 30 || !nums.every(x => Number.isInteger(x) && x >= 0 && x <= 10000))
        throw Error("Use 1–30 integers from 0 to 10000.");
    const sum = nums.reduce((a, b) => a + b, 0);
    // The source starts at zero, so this preliminary check always passes.
    let valid = false;
    for (let i = 0; i <= m && !valid; i++) valid = sum * i % n === 0;
    const show = playback(), dp = Array.from({ length: m + 1 }, () => new Set());
    dp[0].add(0);
    let size = 0, value = "—";
    function rows() {
        const start = Math.max(0, Math.min(size - 2, m - 4));
        return [
            ["Mean", [sum + " / " + n, "x = " + value], ["teal", "brass"]],
            ...dp.slice(start, start + 5).map((set, j) => {
                const sample = [...set].sort((a, b) => a - b).slice(0, 7);
                if (set.size > 7) sample.push("…");
                return ["Size " + (start + j), [sample.join("  ") || "∅"], [start + j === size ? "brass" : "neutral"]];
            })
        ];
    }
    if (!valid) return show("COMPLETE", "No candidate size.", rows, false);
    show("SEED", "The empty subset has sum zero.", rows);
    for (value of nums) {
        for (size = m; size >= 1; size--) {
            for (const t of dp[size - 1]) dp[size].add(t + value);
            show("ADD " + value, "Extend size " + (size - 1) + " sums by " + value + " in descending size order.", rows);
        }
    }
    value = "—";
    for (size = 1; size <= m; size++) {
        const target = sum * size / n;
        const found = sum * size % n === 0 && dp[size].has(target);
        show("TEST " + size, "Required sum · " + sum * size + " / " + n + (found ? " found" : " unavailable"), rows);
        if (found) return show("MATCH", "Size " + size + " reaches sum " + target + ".", rows, true);
    }
    return show("COMPLETE", "No nonempty split has equal averages.", rows, false);
}

export default {
    id: 805, title, stageOnly: true,
    subtitle: "Build reachable sums by subset size, then look for the same average as the full array.",
    fields: [
        { key: "nums", type: "array", label: "Values", placeholder: "1,2,3,4,5,6,7,8" }
    ],
    presets: [
        { name: "Balanced", input: {"nums":[1,2,3,4,5,6,7,8]} },
        { name: "Unreachable mean", input: {"nums":[3,1]} },
        { name: "Repeated values", input: {"nums":[5,5,5]} }
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    bool splitArraySameAverage(vector<int>& nums) {
        int n = size(nums);
        int m = n / 2;
        int sum = accumulate(begin(nums), end(nums), 0);
        bool valid = false;

        for (int i = 0; i <= m && valid == false; ++i)
            valid = sum * i % n == 0;

        if (! valid)
            return false;

        vector<unordered_set<int>> dp(m + 1);
        dp[0].insert(0);

        for (int x : nums)
        {
            for (int i = m; i >= 1; --i)
            {
                for (auto t : dp[i - 1])
                    dp[i].insert(t + x);
            }
        }

        for (int i = 1; i <= m; ++i)
            if (sum * i % n == 0 && dp[i].count(sum * i / n))
                return true;

        return false;
    }
};`.split("\n"),
    trace
};
