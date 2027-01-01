import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1090. Largest Values From Labels";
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

function heap(before) {
    const data = [];
    function push(value) {
        let i = data.length;
        while (i) {
            const parent = (i - 1) >> 1;
            if (!before(value, data[parent])) break;
            data[i] = data[parent];
            i = parent;
        }
        data[i] = value;
    }
    function pop() {
        const top = data[0], last = data.pop();
        if (data.length) {
            let i = 0;
            while (2 * i + 1 < data.length) {
                let child = 2 * i + 1;
                if (child + 1 < data.length && before(data[child + 1], data[child])) child++;
                if (!before(data[child], last)) break;
                data[i] = data[child];
                i = child;
            }
            data[i] = last;
        }
        return top;
    }
    return { data, push, pop };
}

function heapTrace({ values, labels, numWanted, useLimit }) {
    const show = playback(), groups = new Map(), pool = heap((a, b) => a > b);
    let label, sum = 0, taken = 0;
    const build = () => [
        ["Label", [label ?? "—", "Limit " + useLimit], ["brass", "indigo"]],
        ["Min heap", groups.get(label)?.data.slice(0, 8) ?? [], ["brass"]],
        ["Max heap", pool.data.slice(0, 8), ["teal"]],
        ["Picked", [taken + " / " + numWanted, "Sum " + sum], ["teal", "emerald"]]
    ];
    for (let i = 0; i < values.length; i++) {
        label = labels[i];
        if (!groups.has(label)) groups.set(label, heap((a, b) => a < b));
        const group = groups.get(label);
        group.push(values[i]);
        const removed = group.data.length > useLimit ? group.pop() : undefined;
        show("GROUP", "Push " + values[i] + (removed === undefined ? "." : " · discard minimum " + removed), build);
    }
    for (label of [...groups.keys()].sort((a, b) => a - b)) {
        const group = groups.get(label);
        while (group.data.length) {
            const v = group.pop();
            pool.push(v);
            show("TRANSFER", "Move " + v + " into the global max heap.", build);
        }
    }
    label = undefined;
    while (taken < numWanted && pool.data.length) {
        const v = pool.pop();
        sum += v;
        taken++;
        show("TAKE", "Add the largest remaining value · " + v, build);
    }
    return show("COMPLETE", "Maximum score · " + sum, build, sum);
}

function sortTrace({ values, labels, numWanted, useLimit }) {
    const show = playback(), hits = new Map();
    const pairs = values.map((v, i) => [v, labels[i]]).sort(([a, x], [b, y]) => b - a || y - x);
    let sum = 0, i = 0;
    function build() {
        const start = Math.max(0, Math.min(i - 2, pairs.length - 6));
        const window = pairs.slice(start, start + 6);
        const colors = window.map((_, j) => start + j === i ? "brass" : "neutral");
        return [
            ["Value", window.map(p => p[0]), colors],
            ["Label", window.map(p => p[1]), colors],
            ["Hits", window.map(([, label]) => hits.get(label) ?? 0), colors],
            ["Budget", ["Left " + numWanted, "Sum " + sum], ["teal", "emerald"]]
        ];
    }
    show("SORT", "Order pairs by decreasing value, then decreasing label.", build);
    for (; i < pairs.length && numWanted; i++) {
        const [v, label] = pairs[i];
        const count = (hits.get(label) ?? 0) + 1;
        hits.set(label, count);
        if (count <= useLimit) {
            sum += v;
            numWanted--;
            show("TAKE", "Label " + label + " · use " + count + " of " + useLimit, build);
        } else show("SKIP", "Label " + label + " exceeds its limit.", build);
    }
    return show("COMPLETE", "Maximum score · " + sum, build, sum);
}

export default {
    id: 1090, title, stageOnly: true,
    subtitle: "Limit each label with heaps or scan descending value and label pairs.",
    fields: [
        { key: "values", type: "array", label: "Values", placeholder: "5,4,3,2,1" },
        { key: "labels", type: "array", label: "Labels", placeholder: "1,1,2,2,3" },
        { key: "numWanted", type: "number", label: "Items wanted", placeholder: "3" },
        { key: "useLimit", type: "number", label: "Limit per label", placeholder: "1" }
    ],
    presets: [
        { name: "Label cap", input: { values: [5,4,3,2,1], labels: [1,1,2,2,3], numWanted: 3, useLimit: 1 } },
        { name: "Replace minimum", input: { values: [2,8,6,9], labels: [1,1,2,1], numWanted: 3, useLimit: 2 } },
        { name: "Tied values", input: { values: [7,7,7,4], labels: [2,1,2,1], numWanted: 4, useLimit: 1 } }
    ],
    randomInput() {
        return { values: Array.from({ length: 7 }, () => roll(20)),
            labels: Array.from({ length: 7 }, () => roll(3)), numWanted: 2 + roll(4), useLimit: 1 + roll(2) };
    },
    approaches: [{
        name: "C++ · Label heaps",
        code: `class Solution {
public:
    int largestValsFromLabels(vector<int>& values, vector<int>& labels, int numWanted, int useLimit) {
        map<int, priority_queue<int, vector<int>, greater<>>> pq;
        int n = values.size();

        for (int i = 0; i < n; ++i)
        {
            pq[labels[i]].push(values[i]);

            if (pq[labels[i]].size() > useLimit)
                pq[labels[i]].pop();
        }

        priority_queue<int> pqq;

        for (auto& h : pq)
        {
            while (h.second.size())
            {
                pqq.push(h.second.top());
                h.second.pop();
            }
        }

        int sum = 0;

        for (int i = 0; i < numWanted && pqq.size(); ++i)
        {
            sum += pqq.top();
            pqq.pop();
        }

        return sum;
    }
};`.split("\n"),
        trace: heapTrace
    }, {
        name: "C++ · Descending pairs",
        code: `class Solution {
public:
    int largestValsFromLabels(vector<int>& values, vector<int>& labels, int numWanted, int useLimit) {
        int n = values.size();
        vector<pair<int, int>> vec(n);
        map<int, int> hit;
        int sum = 0;

        for (int i = 0; i < n; ++i)
            vec[i] = {values[i], labels[i]};

        sort(begin(vec), end(vec), greater());

        for (int i = 0; i < n && numWanted; ++i)
            if (++ hit[vec[i].second] <= useLimit)
            {
                sum += vec[i].first;
                -- numWanted;
            }

        return sum;
    }
};`.split("\n"),
        trace: sortTrace
    }]
};
