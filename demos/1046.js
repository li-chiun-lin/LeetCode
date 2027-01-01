import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1046. Last Stone Weight";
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

function trace({ stones }) {
    const show = playback(), heap = [...stones];
    function swap(i, j) {
        [heap[i], heap[j]] = [heap[j], heap[i]];
    }
    function sink(i) {
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (heap[child + 1] > heap[child]) child++;
            if (heap[i] >= heap[child]) break;
            swap(i, child);
            i = child;
        }
    }
    function pop() {
        swap(0, heap.length - 1);
        const top = heap.pop();
        sink(0);
        return top;
    }
    for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i--) sink(i);
    const row = () => ["Max heap", heap, ["brass"]];
    show("HEAPIFY", "The heaviest stone sits at the root.", () => [row()]);
    while (heap.length > 1) {
        const y = pop(), x = pop();
        if (x !== y) {
            let i = heap.push(y - x) - 1;
            while (i > 0) {
                const parent = Math.floor((i - 1) / 2);
                if (heap[parent] >= heap[i]) break;
                swap(i, parent);
                i = parent;
            }
        }
        show("SMASH", x === y ? "Equal weights cancel." : "Return the difference to the heap.", () => [
            ["Removed", [y, x], ["crimson", "crimson"]],
            ["Difference", [y + " − " + x + " = " + (y - x)], ["teal"]], row()
        ]);
    }
    return show("COMPLETE", "Remaining weight · " + (heap[0] ?? 0), () => [row()], heap[0] ?? 0);
}

export default {
    id: 1046, title, stageOnly: true,
    subtitle: "Pop the two heaviest stones from a max heap. Push back only a nonzero difference.",
    fields: [
        {"key":"stones","type":"array","label":"Stone weights","placeholder":"2,7,4,1,8,1"}
    ],
    presets: [
        {"name":"Repeated smashes","input":{"stones":[2,7,4,1,8,1]}},
        {"name":"Equal pair","input":{"stones":[5,5]}},
        {"name":"One stone","input":{"stones":[9]}}
    ],
    randomInput() {
        return { stones: Array.from({ length: 4 + roll(6) }, () => 1 + roll(15)) };
    },
    code: `class Solution {
public:
    int lastStoneWeight(vector<int>& stones) {
        priority_queue<int> pq(stones.begin(), stones.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        while (pq.size() > 1)
        {
            int y = pq.top();
            pq.pop();
            int x = pq.top();
            pq.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (x != y)
                pq.push(y - x);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return pq.size() ? pq.top() : 0;
    }
};`.split("\n"),
    trace
};
