import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1005. Maximize Sum Of Array After K Negations";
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

function maximize({ nums, k }, collect) {
    if (!nums.length || !nums.every(Number.isInteger) || !Number.isInteger(k) || k < 0)
        throw Error("Enter integers and a nonnegative flip count.");
    const show = playback(), neg = [], heap = [];
    let sum = 0, min = Infinity, index = 0, used = 0;
    function push(v) {
        let i = heap.length;
        while (i && heap[(i - 1) >> 1] < v) {
            const parent = (i - 1) >> 1;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = v;
    }
    function pop() {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
            let i = 0;
            while (2 * i + 1 < heap.length) {
                let child = 2 * i + 1;
                if (heap[child + 1] > heap[child]) child++;
                if (heap[child] <= last) break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
        }
        return top;
    }
    function build() {
        const start = Math.max(0, index - 7);
        const values = nums.slice(start, start + 8);
        return [
            ["From " + start, values, values.map((v, i) => start + i === index ? "brass" : v < 0 ? "crimson" : "neutral")],
            heap.length || !collect ? [heap.length > 8 ? "Heap [0:8]" : "Heap", heap.slice(0, 8), ["brass"]] :
                [neg.length - used > 8 ? "Next 8" : "Indices", neg.slice(used, used + 8)],
            ["State", ["k = " + k, "min |x| = " + min], ["indigo", "teal"]],
            ["Sum", [sum], ["emerald"]]
        ];
    }
    for (; index < nums.length; index++) {
        const v = nums[index];
        if (v >= 0) sum += v;
        else if (collect) neg.push(index);
        else push(-v);
        min = Math.min(min, Math.abs(v));
        show("SCAN", v >= 0 ? "Add " + v + " to the sum." : collect ? "Save negative index " + index + "." : "Queue magnitude " + -v + ".", build);
    }
    if (collect && neg.length <= k) {
        for (const i of neg) sum -= nums[i];
        used = neg.length;
        k -= neg.length;
        show("FLIP ALL", "Add all " + used + " negative magnitudes.", build);
    } else {
        if (collect) {
            for (const i of neg) push(-nums[i]);
            used = neg.length;
            show("BUILD HEAP", "More negatives than flips. Prioritize large magnitudes.", build);
        }
        while (heap.length && k) {
            const v = pop();
            sum += v;
            k--;
            show("FLIP MAX", "Pop " + v + " and add it to the sum.", build);
        }
        while (heap.length) {
            const v = pop();
            sum -= v;
            show("KEEP NEGATIVE", "No flips left. Subtract " + v + ".", build);
        }
    }
    if (k % 2) sum -= 2 * min;
    if (k) show("PARITY", k % 2 ? "One unpaired flip costs " + 2 * min + "." : "All remaining flips cancel in pairs.", build);
    return show("COMPLETE", "Maximum sum · " + sum, build, sum);
}

export default {
    id: 1005, title, stageOnly: true,
    subtitle: "Flip the largest negative magnitudes first. Extra pairs of flips cancel.",
    fields: [
        { key: "nums", type: "array", label: "Numbers", placeholder: "-4,2,-7,-1" },
        { key: "k", type: "number", label: "Flips", placeholder: "2" }
    ],
    presets: [
        { name: "Limited flips", input: { nums: [-4,2,-7,-1], k: 2 } },
        { name: "Odd remainder", input: { nums: [3,-1,4], k: 2 } },
        { name: "Zero absorbs flips", input: { nums: [0,-3,2], k: 4 } },
        { name: "Exact count", input: { nums: [-5,-2,1], k: 2 } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(19) - 9), k: 1 + roll(9) };
    },
    approaches: [{
        name: "C++ · Collect indices",
        subtitle: "Build a max heap only when there are too many negatives.",
        code: `class Solution {
public:
    int largestSumAfterKNegations(vector<int>& nums, int k) {
        int sum = 0;
        vector<int> neg;
        int m = INT_MAX;

        for (int i = 0; i < nums.size(); ++i)
        {
            if (nums[i] < 0)
                neg.push_back(i);
            else
                sum += nums[i];

            m = min(m, abs(nums[i]));
        }

        int n = neg.size();

        if (n > k)
        {
            priority_queue<int> pq;

            for (int i : neg)
                pq.push(- nums[i]);

            while (-- k >= 0)
            {
                sum += pq.top();
                pq.pop();
            }

            while (pq.size())
            {
                sum -= pq.top();
                pq.pop();
            }
        }
        else if (n < k)
        {
            for (int i : neg)
                sum -= nums[i];

            k -= n;

            if (k % 2)
                sum -= m * 2;
        }
        else
        {
            for (int i : neg)
                sum -= nums[i];
        }

        return sum;
    }
};`.split("\n"),
        trace: input => maximize(input, true)
    }, {
        name: "C++ · Heap during scan",
        subtitle: "Push each negative magnitude as soon as it appears.",
        code: `class Solution {
public:
    int largestSumAfterKNegations(vector<int>& nums, int k) {
        int sum = 0;
        int m = INT_MAX;
        priority_queue<int> pq;

        for (int i = 0; i < nums.size(); ++i)
        {
            // collect the neg of each negtive element
            if (nums[i] < 0)
                pq.push(- nums[i]);
            else
                sum += nums[i];

            // meanwhile, find the min abs element
            m = min(m, abs(nums[i]));
        }

        // for each neg element, we add it's positive value.
        while (pq.size() && k)
        {
            sum += pq.top();
            pq.pop();
            -- k;
        }

        // if there are more neg elements left, we add it's negitive value.
        while (pq.size())
        {
            sum -= pq.top();
            pq.pop();
        }

        // if there are any k left, any 2 of them can be annihilated.
        // we only have to consider the possibly 1 final k.
        // since at this time, we have alreay handle all the positive and negtive elements
        // we have to neg the min abs element from the sum.
        if (k % 2)
            sum -= m * 2;

        return sum;
    }
};`.split("\n"),
        trace: input => maximize(input, false)
    }]
};
