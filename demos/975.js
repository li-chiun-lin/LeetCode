import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "975. Odd Even Jump";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);

                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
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

function trace({ arr }, useStack) {
    const n = arr.length, show = playback();
    if (!n) throw Error("Enter at least one value.");
    const hi = Array(n).fill(-1), lo = Array(n).fill(-1);
    const odd = Array(n).fill(0), even = Array(n).fill(0);
    const keys = [], index = new Map();
    let count = 1;
    function frame(phase, note, i, stack, result) {
        return show(phase, note, () => {
            const start = Math.max(0, Math.min(i - 3, n - 6));
            const ids = arr.slice(start, start + 6).map((_, j) => start + j);
            const colors = ids.map(j => j === i ? "brass" : j === hi[i] || j === lo[i] ? "teal" : "neutral");
            const rows = [
                ["Index", ids, colors], ["Value", ids.map(j => arr[j]), colors],
                ["Odd →", ids.map(j => hi[j] < 0 ? "–" : hi[j]), colors],
                ["Even →", ids.map(j => lo[j] < 0 ? "–" : lo[j]), colors]
            ];
            if (stack) rows.push(["Stack", stack.slice(-6)]);
            else {
                if (!useStack) rows.push(["Value→i", keys.slice(0, 6).map(k => k + "→" + index.get(k))]);
                for (const [label, dp] of [["Odd OK", odd], ["Even OK", even]])
                    rows.push([label, ids.map(j => j < i ? "·" : dp[j]), ids.map(j => dp[j] ? "emerald" : "neutral")]);
                rows.push(["Good", [count], ["emerald"]]);
            }
            return { rows };
        }, result);
    }
    const ids = arr.map((_, i) => i);
    function preprocess(next, direction) {
        ids.sort((a, b) => direction * (arr[a] - arr[b]) || a - b);
        const stack = [];
        for (const i of ids) {
            while (stack.length && stack.at(-1) < i) next[stack.pop()] = i;
            stack.push(i);
            frame(direction > 0 ? "ODD TARGETS" : "EVEN TARGETS", "Resolve smaller indices and push " + i + ".", i, stack);
        }
    }
    function bound(value, upper) {
        let l = 0, r = keys.length;
        while (l < r) {
            const mid = (l + r) >> 1;
            if (keys[mid] < value || (upper && keys[mid] === value)) l = mid + 1;
            else r = mid;
        }
        return l;
    }
    if (useStack) {
        preprocess(hi, 1);
        preprocess(lo, -1);
    } else {
        keys.push(arr[n - 1]);
        index.set(arr[n - 1], n - 1);
    }
    odd[n - 1] = even[n - 1] = 1;
    frame("SEED", "Both jump parities succeed at the last index.", n - 1);
    for (let i = n - 2; i >= 0; i--) {
        let pos;
        if (!useStack) {
            pos = bound(arr[i], false);
            const prev = bound(arr[i], true) - 1;
            if (pos < keys.length) hi[i] = index.get(keys[pos]);
            if (prev >= 0) lo[i] = index.get(keys[prev]);
        }
        if (hi[i] !== -1) odd[i] = even[hi[i]];
        if (lo[i] !== -1) even[i] = odd[lo[i]];
        if (odd[i]) count++;
        if (!useStack) {
            if (!index.has(arr[i])) keys.splice(pos, 0, arr[i]);
            index.set(arr[i], i);
        }
        frame("LOOK BACK", "Index " + i + " · read the opposite parity at each target.", i);
    }
    return frame("COMPLETE", count + " starts can reach the end.", 0, null, count);
}

export default {
    id: 975, title, stageOnly: true,
    subtitle: "Build jump targets and propagate reachability backwards from the last index.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"10,13,12,14,15"}
    ],
    presets: [
        {"name":"Two starts","input":{"arr":[10,13,12,14,15]}},
        {"name":"Equal targets","input":{"arr":[2,3,1,1,4]}},
        {"name":"Alternating","input":{"arr":[5,1,3,4,2]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(9)) };
    },
    approaches: [{
        name: "C++ · Ordered map",
        subtitle: "Find the ceiling and floor in the suffix before replacing the value’s index.",
        code: `class Solution {
public:
    int oddEvenJumps(vector<int>& arr) {
        int n = arr.size();
        vector<vector<int>> next(2, vector<int>(n));
        next[0].back() = 1;
        next[1].back() = 1;

        map<int, int> mp;
        mp[arr.back()] = n - 1;

        int ans = 1;

        for (int i = n - 2; i >= 0; --i)
        {
            auto ub = mp.lower_bound(arr[i]);
            auto lb = mp.upper_bound(arr[i]);

            if (ub != end(mp))
                next[0][i] = next[1][ub->second];

            if (lb != begin(mp))
                next[1][i] = next[0][prev(lb)->second];

            if (next[0][i])
                ++ ans;

            mp[arr[i]] = i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Monotonic stacks",
        subtitle: "Sort by value in each direction, breaking ties by ascending index.",
        code: `class Solution {
    void print(vector<int>& v)
    {
        for (auto x : v)
            cout << x << " ";
        cout << "\n";
    }

public:
    int oddEvenJumps(vector<int>& arr) {
        int n = arr.size();
        vector<int> next_hi(n, -1), next_lo(n, -1);
        vector<int> idx(n);
        iota(begin(idx), end(idx), 0);

        auto cmp_hi = [&](int a, int b)
        {
            return arr[a] == arr[b] ? a < b : arr[a] < arr[b];
        };

        auto cmp_lo = [&](int a, int b)
        {
            return arr[a] == arr[b] ? a < b : arr[a] > arr[b];
        };

        auto preprocess = [&](function<int(int, int)> cmp, vector<int>& next)
        {
            sort(begin(idx), end(idx), cmp);
            stack<int> sta;

            for (int i : idx)
            {
                while (sta.size() && sta.top() < i)
                {
                    next[sta.top()] = i;
                    sta.pop();
                }

                sta.push(i);
            }
        };

        preprocess(cmp_hi, next_hi);
        preprocess(cmp_lo, next_lo);

        int ans = 1;
        vector<int> l(n), h(n);

        l.back() = 1;
        h.back() = 1;

        for (int i = n - 2; i >= 0; --i)
        {
            if (next_hi[i] != -1)
                h[i] = l[next_hi[i]];

            if (next_lo[i] != -1)
                l[i] = h[next_lo[i]];

            if (h[i])
                ++ ans;
        }

        return ans;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
