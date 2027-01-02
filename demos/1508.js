import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1508. Range Sum of Sorted Subarray Sums";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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

function trace({ nums, n, left, right }, sortAll) {
    if (n !== nums.length || !Number.isInteger(left) || !Number.isInteger(right) ||
        left < 1 || right < left || right > n * (n + 1) / 2 || nums.some(x => !Number.isInteger(x) || x < 1))
        throw Error("Check the length, positive values and rank interval.");
    const show = playback(sortAll ? "Full sort" : "Bounded max-heap");
    const acc = [0], values = [];
    let sum = 0, rank = 0;
    function build(lo, hi) {
        return () => [
            ["Values", nums, nums.map((_, p) => p >= lo && p < hi ? "teal" : "neutral")],
            ["Prefix", acc, acc.map((_, p) => p === lo || p === hi ? "brass" : "neutral")],
            [sortAll ? "Sums" : "Heap", values.slice(0, 24), values.slice(0, 24).map((_, p) =>
                sortAll ? (rank && p + 1 === rank ? "brass" : rank && p >= left - 1 && p < right ? "teal" : "neutral")
                    : p === 0 ? "brass" : "neutral")],
            ["Ranks", [left + " to " + right, "sum = " + sum], "emerald"]
        ];
    }
    function push(x) {
        let i = values.length;
        values.push(x);
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (values[p] >= x) break;
            values[i] = values[p];
            i = p;
        }
        values[i] = x;
    }
    function pop() {
        const top = values[0], last = values.pop();
        if (!values.length) return top;
        let i = 0;
        while (2 * i + 1 < values.length) {
            let child = 2 * i + 1;
            if (values[child + 1] > values[child]) child++;
            if (values[child] <= last) break;
            values[i] = values[child];
            i = child;
        }
        values[i] = last;
        return top;
    }
    for (let i = 0; i < n; i++) {
        acc.push(acc[i] + nums[i]);
        show("PREFIX", acc[i] + " + " + nums[i] + " = " + acc[i + 1], build(i, i + 1));
    }
    for (let i = 1; i <= n; i++) {
        for (let j = 0; j < i; j++) {
            const x = acc[i] - acc[j];
            if (sortAll) values.push(x);
            else push(x);
            const drop = !sortAll && values.length > right ? ", drop max " + pop() : "";
            show("INSERT", acc[i] + " − " + acc[j] + " = " + x + drop, build(j, i));
        }
    }
    if (sortAll) {
        values.sort((a, b) => a - b);
        rank = left;
        show("SORT", "Order all sums from smallest to largest.", build());
        for (; rank <= right; rank++) {
            sum += values[rank - 1];
            show("ADD", "Rank " + rank + " adds " + values[rank - 1], build());
        }
        rank = 0;
    } else {
        while (values.length >= left) {
            rank = values.length;
            const x = pop();
            sum += x;
            show("POP", "Rank " + rank + " adds " + x, build());
        }
    }
    sum %= 1000000007;
    return show("COMPLETE", "Range sum modulo 1,000,000,007 = " + sum, build(), sum);
}

export default {
    id: 1508, title, stageOnly: true,
    subtitle: "Subtract prefix sums to generate subarray sums. Accumulate the inclusive rank interval.",
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,2,3,4"},
        {"key":"n","type":"number","label":"Length","placeholder":"4"},
        {"key":"left","type":"number","label":"First rank","placeholder":"3"},
        {"key":"right","type":"number","label":"Last rank","placeholder":"6"}
    ],
    presets: [
        {"name":"Middle ranks","input":{"nums":[1,2,3,4],"n":4,"left":3,"right":6}},
        {"name":"Ties","input":{"nums":[2,2,2],"n":3,"left":2,"right":2}},
        {"name":"Whole range","input":{"nums":[3,1,2],"n":3,"left":1,"right":6}}
    ],
    randomInput() {
        const n = 3 + roll(3), count = n * (n + 1) / 2;
        const left = 1 + roll(count);
        return { nums: Array.from({ length: n }, () => 1 + roll(9)), n, left, right: left + roll(count - left + 1) };
    },
    approaches: [
        { name: "Prefix sums and capped max-heap", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    int rangeSum(vector<int>& nums, int n, int left, int right) {
        vector<int> acc(n + 1);
        
        for (int i = 0; i < n; ++i)
            acc[i + 1] = acc[i] + nums[i];
        
        priority_queue<int> pq;
        
        for (int i = 0; i <= n; ++i)
            for (int j = 0; j < i; ++j)
            {
                pq.push(acc[i] - acc[j]);
                
                if (pq.size() > right)
                    pq.pop();
            }
        
        long long sum = 0;
        int m = 1e9 + 7;
        
        while (pq.size() >= left)
        {
            sum += pq.top();
            pq.pop();
        }
        
        return sum % m;
    }
};`.split("\n") },
        { name: "Prefix sums and full sort", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    int rangeSum(vector<int>& nums, int n, int left, int right) {
        vector<int> acc(n + 1);
        
        for (int i = 0; i < n; ++i)
            acc[i + 1] = acc[i] + nums[i];
        
        vector<int> new_array;
        
        for (int i = 0; i <= n; ++i)
            for (int j = 0; j < i; ++j)
                new_array.push_back(acc[i] - acc[j]);
        
        sort(begin(new_array), end(new_array));

        long long sum = 0;
        int m = 1e9 + 7;
        
        for (int i = left - 1; i < right; ++i)
            sum += new_array[i];
        
        return sum % m;
    }
};`.split("\n") }
    ]
};
