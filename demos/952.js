import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "952. Largest Component Size by Common Factor";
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
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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
    if (!nums.length || nums.some(x => !Number.isInteger(x) || x < 1 || x > 100000))
        throw Error("Enter positive integers up to 100000.");
    const show = playback(), counts = new Map();
    const g = Array.from({ length: Math.max(...nums) + 1 }, (_, i) => i);
    function find(x) {
        let root = x;
        while (g[root] !== root) root = g[root];
        while (x !== root) {
            const next = g[x];
            g[x] = root;
            x = next;
        }
        return root;
    }
    function join(x, y) {
        g[find(x)] = find(y);
    }
    let best = 1, index = 0, factors = [];
    const build = () => {
        const start = Math.max(0, Math.min(index - 1, nums.length - 4));
        const group = nums.slice(start, start + 4), roots = group.map(find);
        const colors = group.map(x => x === nums[index] ? "brass" : "neutral");
        return [
            ["Numbers", group, colors],
            ["Root", roots, roots.map(r => r === find(nums[index]) ? "teal" : "indigo")],
            ...(factors.length ? [["Factors", factors, ["teal", "teal"]]] :
                [["Count", roots.map(r => counts.get(r) ?? 0)], ["Largest", [best], ["emerald"]]])
        ];
    };
    for (const [i, x] of nums.entries()) {
        index = i;
        for (let p = 2; p * p <= x; ++p) {
            if (x % p) continue;
            join(x, p);
            join(x, x / p);
            factors = [p, x / p];
            show("UNION", "Link " + x + " to " + p + " and " + x / p + ".", build);
        }
    }
    factors = [];
    for (const [i, x] of nums.entries()) {
        index = i;
        const root = find(x);
        counts.set(root, (counts.get(root) ?? 0) + 1);
        best = Math.max(best, counts.get(root));
        show("COUNT", "Count " + x + " under root " + root + ".", build);
    }
    return show("RETURN " + best, "Largest component contains " + best + " input values.", build, best);
}

export default {
    id: 952, title, stageOnly: true,
    subtitle: "Join each number to both divisors of every factor pair, then count input members.",
    fields: [
        {"key":"nums","type":"array","label":"Distinct positive integers","placeholder":"4,6,15,35"}
    ],
    presets: [
        {"name":"Factor chain","input":{"nums":[4,6,15,35]}},
        {"name":"Two groups","input":{"nums":[20,50,9,63]}},
        {"name":"Isolated","input":{"nums":[1,3,7,11]}}
    ],
    randomInput() {
        const pool = Array.from({ length: 40 }, (_, i) => i + 1);
        return { nums: Array.from({ length: 6 }, () => pool.splice(roll(pool.length), 1)[0]) };
    },
    code: String.raw`class Solution {
public:
    int largestComponentSize(vector<int>& nums) {
        int n = size(nums);
        int m = *max_element(begin(nums), end(nums));
        vector<int> g(m + 1);

        iota(begin(g), end(g), 0);

        function<int(int)> find = [&](int x)
        {
            return x == g[x] ? x : g[x] = find(g[x]);
        };

        auto join = [&](int x, int y)
        {
            g[find(x)] = find(y);
        };

        for (auto x : nums)
            for (int p = 2; p * p <= x; ++ p)
                if (x % p == 0)
                {
                    join(x, p);
                    join(x, x / p);
                }

        int ans = 1;
        map<int, int> cnt;

        for (auto x : nums)
            ans = max(ans, ++ cnt[find(x)]);

        return ans;
    }
};`.split("\n"),
    trace
};
