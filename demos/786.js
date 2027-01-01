import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "786. K-th Smallest Prime Fraction";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ arr, k }) {
    const heap = [], show = playback();
    const less = ([a, b], [c, d]) => a * d < b * c;
    function push(pair) {
        let i = heap.length;
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (!less(heap[p], pair)) break;
            heap[i] = heap[p];
            i = p;
        }
        heap[i] = pair;
    }
    function pop() {
        const top = heap[0], last = heap.pop();
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (child + 1 < heap.length && less(heap[child], heap[child + 1])) child++;
            if (!less(last, heap[child])) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
        return top;
    }
    const rows = (pair, removed) => [
        ["Capacity", [heap.length + " / " + k]],
        ...(pair ? [["Insert", [pair.join("/")], ["brass"]], ["Removed", removed ? [removed.join("/")] : [], ["crimson"]]] : []),
        ["Heap top", [heap[0].join("/")], ["teal"]],
        ["Children", heap.slice(1, 3).map(f => f.join("/"))],
        ["Level 3", heap.slice(3, 7).map(f => f.join("/"))]
    ];
    for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
            const pair = [arr[i], arr[j]];
            push(pair);
            const removed = heap.length > k ? pop() : null;
            show(removed ? "TRIM" : "INSERT", removed ? "Discard the largest fraction to keep k." : "Bubble the new fraction up the heap.", () => rows(pair, removed));
        }
    }
    return show("RANK " + k, "The heap maximum has rank " + k + ".", () => rows(), heap[0]);
}

export default {
    id: 786, title, stageOnly: true,
    subtitle: "Keep the k smallest fractions in a max-heap ordered by cross products.",
    fields: [
        {"key":"arr","type":"array","label":"1 followed by increasing primes","placeholder":"1,2,3,5"},
        {"key":"k","type":"number","label":"Rank","placeholder":"3"}
    ],
    presets: [
        {"name":"Third","input":{"arr":[1,2,3,5],"k":3}},
        {"name":"Smallest","input":{"arr":[1,3,7,11],"k":1}},
        {"name":"Largest","input":{"arr":[1,2,7],"k":3}}
    ],
    randomInput() {
        const arr = [1, 2, 3, 5, 7, 11].slice(0, 3 + roll(4));
        return { arr, k: 1 + roll(arr.length * (arr.length - 1) / 2) };
    },
    code: `class cmp
{
public:
    bool operator()(pair<int, int>& a, pair<int, int>& b)
    {
        return a.first * b.second < a.second * b.first;
    }
};

class Solution {
public:
    vector<int> kthSmallestPrimeFraction(vector<int>& arr, int k) {
        int n = arr.size();
        priority_queue<
            pair<int, int>,
            vector<pair<int, int>>,
            cmp
            > pq;

        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
            {
                pq.push({arr[i], arr[j]});

                if (pq.size() > k)
                    pq.pop();
            }

        return {pq.top().first, pq.top().second};
    }
};`.split("\n"),
    trace
};
