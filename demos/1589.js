import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1589. Maximum Sum Obtained of Any Permutation";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function matrix(raw) {
    const rows = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(rows) || !rows.length || !rows.every(row => Array.isArray(row) &&
        row.length && row.length === rows[0].length && row.every(Number.isSafeInteger)))
        throw Error("Enter a rectangular JSON array of integers.");
    return rows.map(row => row.slice());
}

function trace({ nums, requests }) {
    const ranges = matrix(requests), n = nums.length;
    if (!n || n > 18 || ranges.length > 30 || !nums.every(Number.isInteger) ||
        ranges.some(r => r.length !== 2 || r[0] < 0 || r[1] < r[0] || r[1] >= n))
        throw Error("Use up to 18 integers and 30 valid inclusive ranges.");
    const show = playback(), diff = Array(n + 1).fill(0), counts = [], values = [...nums];
    let sum = 0, acc = 0;
    const rows = (l, r, pair) => [
        ["Values", values, values.map((_, i) => i === pair ? "brass" : "neutral")],
        ["Delta", diff, diff.map((_, i) => i === l || i === r ? "brass" : "neutral")],
        ["Counts", counts, counts.map((_, i) => i === pair ? "brass" : i < pair ? "teal" : "neutral")],
        ["Total", [sum], ["emerald"]]
    ];
    for (const [l, r] of ranges) {
        diff[l]++;
        diff[r + 1]--;
        show("RANGE", "Add 1 at " + l + " and subtract 1 at " + (r + 1) + ".", rows(l, r + 1));
    }
    for (let i = 0; i <= n; i++) {
        counts.push(acc += diff[i]);
        show("PREFIX", "Coverage at " + i + " = " + acc, rows(i));
    }
    // Reading sorted counts in order gives the successive max-heap tops.
    counts.sort((a, b) => b - a);
    values.sort((a, b) => b - a);
    for (let i = 0; i < n; i++) {
        sum = (sum + counts[i] * values[i]) % 1000000007;
        show("PAIR", "Add " + counts[i] + " × " + values[i] + " modulo 1000000007.", rows(null, null, i));
    }
    return show("COMPLETE", "Maximum total modulo 1000000007 = " + sum, rows(null, null, n), sum);
}

export default {
    id: 1589, title, stageOnly: true,
    subtitle: "Count requests with a difference array, then pair the largest counts and values.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,2,3,4,5"},
        {"key":"requests","type":"text","label":"Inclusive ranges (JSON)","placeholder":"[[1,3],[0,1]]"}
    ],
    presets: [
        {"name":"Overlap","input":{"nums":[1,2,3,4,5],"requests":"[[1,3],[0,1]]"}},
        {"name":"Repeated","input":{"nums":[4,1,8],"requests":"[[1,1],[1,1]]"}},
        {"name":"Full range","input":{"nums":[5,7],"requests":"[[0,1]]"}}
    ],
    randomInput() {
        const ranges = Array.from({ length: 4 }, () => [roll(5), roll(5)].sort((a, b) => a - b));
        return { nums: Array.from({ length: 5 }, () => roll(10)), requests: JSON.stringify(ranges) };
    },
    code: `class Solution {
public:
    int maxSumRangeQuery(vector<int>& nums, vector<vector<int>>& requests) {
        int n = nums.size();
        vector<int> inter(n + 1);

        for (auto &r : requests)
        {
            ++ inter[r[0]];
            -- inter[r[1] + 1];
        }

        long long acc = 0;
        int m = 1e9 + 7;
        priority_queue<long long> pq;

        for (int i = 0; i <= n; ++i)
            pq.push(acc += inter[i]);

        sort(begin(nums), end(nums), greater<>());

        long long ret = 0;

        for (int i = 0; i < nums.size() && pq.size(); ++i)
        {
            ret = (ret + pq.top() * nums[i]) % m;
            pq.pop();
        }

        return ret;
    }
};`.split("\n"),
    trace
};
