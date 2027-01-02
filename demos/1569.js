import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1569. Number of Ways to Reorder Array to Get Same BST";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "BST reorderings") {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function permutation(n) {
    const a = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
        const j = roll(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function checkOrder(a) {
    if (!a.length || new Set(a).size !== a.length || a.some(x => !Number.isInteger(x) || x < 1 || x > a.length))
        throw Error("Enter a permutation of 1 through n.");
}

function trace({ nums }) {
    checkOrder(nums);
    const show = playback(), mod = 1000000007n;
    const pascal = Array.from({ length: nums.length + 1 }, () => Array(nums.length + 1).fill(1n));
    for (let i = 1; i <= nums.length; i++) {
        for (let j = 1; j < i; j++)
            pascal[i][j] = (pascal[i - 1][j - 1] + pascal[i - 1][j]) % mod;
        show("PASCAL", "Add adjacent entries to form row " + i + ".", () => [
            ["Order", nums], ["Row " + (i - 1), pascal[i - 1].slice(0, i).map(String)],
            ["Row " + i, pascal[i].slice(0, i + 1).map(String), "teal"]
        ]);
    }
    function dfs(order) {
        if (order.length <= 2) {
            show("BASE", "At most two nodes allow one order.", () => [["Subtree", order], ["Ways", [1]]]);
            return 1n;
        }
        const [root, ...rest] = order;
        const left = rest.filter(x => x < root), right = rest.filter(x => x > root);
        const choose = pascal[rest.length][left.length];
        const build = () => [
            ["Order", order, order.map(x => x === root ? "brass" : x < root ? "teal" : "indigo")],
            ["Left", left, "teal"], ["Right", right, "indigo"],
            ["Shuffles", ["C(" + rest.length + "," + left.length + ") = " + choose]]
        ];
        show("PARTITION", "Root " + root + " stays first.", build);
        const l = dfs(left), r = dfs(right);
        const ways = choose * l % mod * r % mod;
        show("COMBINE", "Multiply shuffles by both subtree counts.", () => [
            ...build(), ["Ways", [choose + " x " + l + " x " + r, String(ways)], "emerald"]
        ]);
        return ways;
    }
    const ways = dfs(nums);
    const result = Number(ways % mod - 1n);
    return show("EXCLUDE", "Subtract the original insertion order.", () => [
        ["Order", nums], ["All ways", [String(ways)]], ["Other ways", [result], "emerald"]
    ], result);
}

export default {
    id: 1569, title, stageOnly: true,
    subtitle: "Partition at each root. Count ways to interleave the two subtree orders, then exclude the original.",
    fields: [
        {"key":"nums","type":"array","label":"Insertion order","placeholder":"3,4,5,1,2"}
    ],
    presets: [
        {"name":"Two subtrees","input":{"nums":[3,4,5,1,2]}},
        {"name":"Balanced","input":{"nums":[4,2,6,1,3,5,7]}},
        {"name":"Chain","input":{"nums":[1,2,3]}},
        {"name":"One node","input":{"nums":[1]}}
    ],
    randomInput() {
        return { nums: permutation(4 + roll(5)) };
    },
    code: `class Solution {
    int mod = 1e9 + 7;
    long long dfs(vector<int>& nums, vector<vector<long long>>& pascal)
    {
        int n = nums.size();
        if (n <= 2)
            return 1;
        vector<int> l, r;
        for (int i = 1; i < n; ++i)
        {
            if (nums[i] < nums[0])
                l.push_back(nums[i]);
            else
                r.push_back(nums[i]);
        }
        long long ll = dfs(l, pascal);
        long long rr = dfs(r, pascal);
        return (pascal[n - 1][l.size()] * ll) % mod * rr % mod;
    }
public:
    int numOfWays(vector<int>& nums) {
        int n = nums.size();
        vector<vector<long long>> pascal(n + 1, vector<long long>(n + 1, 1));
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j < i; ++j)
                pascal[i][j] = (pascal[i - 1][j - 1] + pascal[i - 1][j]) % mod;
        return dfs(nums, pascal) % mod - 1;
    }
};`.split("\n"),
    trace
};
