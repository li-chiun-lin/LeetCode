import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "996. Number of Squareful Arrays";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 168;
                let y = 84;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);

                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function square(a, b) {
    const r = Math.floor(Math.sqrt(a + b));
    return r * r === a + b;
}

function trace({ nums }, search) {
    if (!nums.length || nums.length > 12 || !nums.every(v => Number.isInteger(v) && v >= 0 && v <= 1e9))
        throw Error("Use 1 to 12 nonnegative integers up to one billion.");
    const show = playback();
    const result = search(nums, show);
    return show("COMPLETE", "Distinct squareful orders · " + result, () => ({
        caption: "Search complete", rows: [["Input", nums], ["Orders", [result], ["emerald"]]]
    }), result);
}

function swaps(nums, show) {
    let found = 0;
    function dfs(u, values) {
        if (u >= values.length) {
            found++;
            show("ORDER", "Every adjacent sum is square.", () => ({
                caption: "Order " + found, rows: [["Sequence", values, values.map(() => "emerald")]]
            }));
            return 1;
        }
        let count = 0;
        // Only the child gets a copy. Each sibling sees the previous swap.
        for (let v = u; v < values.length; v++) {
            if (v !== u && values[v] === values[u]) continue;
            [values[u], values[v]] = [values[v], values[u]];
            const ok = u === 0 || square(values[u - 1], values[u]);
            show(ok ? "EXTEND" : "PRUNE", u === 0 ? "Choose the first value." :
                values[u - 1] + " + " + values[u] + (ok ? " is square." : " is not square."), () => ({
                caption: "Swap " + u + " ↔ " + v, rows: [
                    ["Values", values, values.map((_, i) => i < u ? "teal" :
                        i === u ? (ok ? "brass" : "crimson") : "neutral")],
                    ["Orders", [found], ["emerald"]]
                ]
            }));
            if (ok) count += dfs(u + 1, values.slice());
        }
        return count;
    }
    return dfs(0, [...nums].sort((a, b) => a - b));
}

function candidates(nums, show) {
    const hist = new Map(), cand = new Map(), path = [];
    for (const v of nums) hist.set(v, (hist.get(v) ?? 0) + 1);
    const keys = [...hist.keys()].sort((a, b) => a - b);
    for (const u of keys) cand.set(u, keys.filter(v => square(u, v)));
    let found = 0;
    function dfs(u, n) {
        if (!n) {
            found++;
            show("ORDER", "The last value completes the path.", () => ({
                caption: "Order " + found, rows: [["Path", [...path, u], nums.map(() => "emerald")]]
            }));
            return 1;
        }
        hist.set(u, hist.get(u) - 1);
        path.push(u);
        const build = () => ({
            caption: "Orders found · " + found, rows: [
                ["Path", path, path.map(() => "teal")],
                ["Values", keys, keys.map(v => cand.get(u).includes(v) && hist.get(v) ? "brass" : "neutral")],
                ["Left", keys.map(v => hist.get(v))]
            ]
        });
        show("CHOOSE", "Gold marks available square-sum neighbors of " + u + ".", build);
        let count = 0;
        for (const v of cand.get(u))
            if (hist.get(v)) count += dfs(v, n - 1);
        if (!count) show("DEAD END", "No complete order extends this path.", build);
        path.pop();
        hist.set(u, hist.get(u) + 1);
        return count;
    }
    let ans = 0;
    for (const u of keys) ans += dfs(u, nums.length - 1);
    return ans;
}

export default {
    id: 996, title, stageOnly: true,
    subtitle: "Count distinct permutations whose adjacent sums are perfect squares.",
    fields: [
        { key: "nums", type: "array", label: "Numbers", placeholder: "1,17,8" }
    ],
    presets: [
        { name: "Two orders", input: { nums: [1,17,8] } },
        { name: "Duplicates", input: { nums: [2,2,2] } },
        { name: "No path", input: { nums: [1,2,4] } },
        { name: "Repeated endpoints", input: { nums: [1,8,1] } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 }, () => [1, 8, 17, 0, 9][roll(5)]) };
    },
    approaches: [{
        name: "C++ · Sorted swaps",
        subtitle: "Carry swaps forward within each call and copy the array on descent.",
        code: `class Solution {
    bool check(int a, int b)
    {
        int r = sqrt(a + b);
        return (r * r) == (a + b);
    }

    int dfs(int u, vector<int> nums)
    {
        int n = size(nums);
        int cnt = 0;

        if (u >= n)
            return 1;

        for (int v = u; v < n; ++v)
            if (v == u || nums[v] != nums[u])
            {
                swap(nums[u], nums[v]);

                if (u == 0 || (u > 0 && check(nums[u - 1], nums[u])))
                    cnt += dfs(u + 1, nums);
            }

        return cnt;
    };

public:
    int numSquarefulPerms(vector<int>& nums) {
        sort(begin(nums), end(nums));
        return dfs(0, nums);
    }
};`.split("\n"),
        trace: input => trace(input, swaps)
    }, {
        name: "C++ · Candidate graph",
        subtitle: "Spend and restore counts along square-sum edges.",
        code: `class Solution {
    bool check(int a, int b)
    {
        int r = sqrt(a + b);
        return (r * r) == (a + b);
    }

public:
    int numSquarefulPerms(vector<int>& nums) {
        map<int, int> hist;
        map<int, set<int>> cand;

        for (auto x : nums)
            ++ hist[x];

        for (auto& [i, _] : hist)
            for (auto& [j, _] : hist)
                if (check(i, j))
                    cand[i].insert(j);

        function<int(int, int)> dfs = [&](int u, int n)
        {
            if (n == 0)
                return 1;

            -- hist[u];

            int cnt = 0;

            for (int v : cand[u])
                if (hist[v])
                    cnt += dfs(v, n - 1);

            ++ hist[u];

            return cnt;
        };

        int ans = 0;

        for (auto& [u, _] : hist)
            ans += dfs(u, size(nums) - 1);

        return ans;
    }
};`.split("\n"),
        trace: input => trace(input, candidates)
    }]
};
