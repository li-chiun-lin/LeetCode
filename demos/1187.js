import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1187. Make Array Strictly Increasing";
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
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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


function trace({ arr1, arr2 }) {
    const show = playback(), pool = [...arr2].sort((a,b) => a-b);
    const inf = 1000000007, memo = new Map();
    const cost = x => x >= inf ? "∞" : x;
    function dfs(i, j, prev) {
        if (i >= arr1.length) return 0;
        const p = prev ? (i ? arr1[i-1] : -2147483648) : pool[j];
        let k = j, hi = pool.length;
        while (k < hi) {
            const mid = (k + hi) >> 1;
            if (pool[mid] <= p) k = mid + 1;
            else hi = mid;
        }
        const key = (i * (pool.length + 1) + k) * 2 + Number(prev);
        const build = () => [
            ["Index", [i, "previous " + (i ? p : "−∞")]],
            ["Original", arr1.slice(i,i+7), [p < arr1[i] ? "teal" : "crimson"]],
            ["Sorted", pool.slice(Math.max(0,k-2), k+4), Array(Math.min(k,2)).fill("neutral").concat("brass")],
            ["Change", [pool[k] ?? "∅"], ["brass"]], ["Cost", [cost(memo.get(key) ?? "?")], ["emerald"]]
        ];
        if (memo.get(key)) {
            show("REUSE", "Read the saved cost for this state.", build);
            return memo.get(key);
        }
        show("BRANCH", "First larger replacement at index " + k + " · " + (p < arr1[i] ? "can keep" : "must replace"), build);
        let ret = inf;
        if (k < pool.length) ret = dfs(i+1, k, false) + 1;
        if (p < arr1[i]) ret = Math.min(ret, dfs(i+1, k, true));
        memo.set(key, ret);
        show("CACHE", "Save the minimum cost from index " + i + ".", build);
        return ret;
    }
    const ret = dfs(0, 0, true), result = ret >= inf ? -1 : ret;
    return show("COMPLETE", result < 0 ? "No increasing sequence exists." : "Minimum replacements · " + result,
        () => [["States", [memo.size]], ["Result", [result], [result < 0 ? "crimson" : "emerald"]]], result);
}

export default {
    id: 1187, title, stageOnly: true,
    subtitle: "Search replacement first, then keeping the current value. Cache costs by position, upper bound and previous source.",
    fields: [
        { key: "arr1", type: "array", label: "Original values", placeholder: "1,5,3,6,7" },
        { key: "arr2", type: "array", label: "Replacement values", placeholder: "1,3,2,4" }
    ],
    presets: [
        { name: "One change", input: { arr1: [1,5,3,6,7], arr2: [1,3,2,4] } },
        { name: "Two changes", input: { arr1: [1,5,3,6,7], arr2: [4,3,1] } },
        { name: "Impossible", input: { arr1: [1,5,3,6,7], arr2: [1,6,3,3] } },
        { name: "Already increasing", input: { arr1: [1,2,3], arr2: [4] } }
    ],
    randomInput() {
        return { arr1: Array.from({ length: 5 }, () => roll(10)), arr2: Array.from({ length: 4 }, () => roll(10)) };
    },
    code: `class Solution {
    int INF = 1e9 + 7;

    int dfs(vector<int>& arr1, vector<int>& arr2, int i, int j, bool prev, vector<vector<vector<int>>>& dp)
    {
        if (i >= arr1.size())
            return 0;

        int p = prev ? i == 0 ? INT_MIN : arr1[i - 1] : arr2[j];
        int k = upper_bound(begin(arr2) + j, end(arr2), p) - begin(arr2);

        if (dp[i][k][prev])
            return dp[i][k][prev];

        int ret = INF;

        if (k < arr2.size())
            ret = dfs(arr1, arr2, i + 1, k, false, dp) + 1;

        if (p < arr1[i])
            ret = min(ret, dfs(arr1, arr2, i + 1, k, true, dp));

        return dp[i][k][prev] = ret;
    }

public:
    int makeArrayIncreasing(vector<int>& arr1, vector<int>& arr2) {
        vector<vector<vector<int>>> dp(arr1.size(),
            vector<vector<int>>(arr2.size() + 1,
            vector<int>(2)));

        sort(begin(arr2), end(arr2));

        int ret = dfs(arr1, arr2, 0, 0, true, dp);

        return ret >= INF ? -1 : ret;
    }
};`.split("\n"),
    trace
};
