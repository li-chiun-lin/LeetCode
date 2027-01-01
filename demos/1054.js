import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1054. Distant Barcodes";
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

export function trace({ barcodes }) {
    const show = playback(), hit = new Map(), heap = [], out = [];
    for (const x of barcodes) hit.set(x, (hit.get(x) ?? 0) + 1);
    const higher = (a, b) => a.count > b.count || (a.count === b.count && a.code > b.code);
    function push(item) {
        let i = heap.length;
        while (i && higher(item, heap[(i - 1) >> 1])) {
            heap[i] = heap[(i - 1) >> 1];
            i = (i - 1) >> 1;
        }
        heap[i] = item;
    }
    function pop() {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
            let i = 0;
            while (2 * i + 1 < heap.length) {
                let j = 2 * i + 1;
                if (heap[j + 1] && higher(heap[j + 1], heap[j])) ++j;
                if (!higher(heap[j], last)) break;
                heap[i] = heap[j];
                i = j;
            }
            heap[i] = last;
        }
        return top;
    }
    for (const [code, count] of [...hit].sort(([a], [b]) => a - b)) push({ code, count });
    const build = () => [
        ["Max heap", heap.slice(0, 6).map(h => `${h.code} × ${h.count}`), ["brass"]],
        [out.length > 12 ? "Last 12" : "Output", out.slice(-12), out.slice(-12).map((_, i, a) => i >= a.length - 2 ? "teal" : "neutral")]
    ];
    show("COUNT", "Each entry shows a barcode and its frequency.", build);
    while (heap.length > 1) {
        const t = pop(), s = pop();
        out.push(t.code, s.code);
        if (--t.count) push(t);
        if (--s.count) push(s);
        show("PAIR", `Write ${t.code} then ${s.code}. Restore remaining counts.`, build);
    }
    if (heap.length) out.push(pop().code);
    return show("COMPLETE", `Placed all ${out.length} barcodes.`, build, out);
}

export default {
    id: 1054, title, stageOnly: true,
    subtitle: "Pop the two most frequent codes, breaking ties by larger value. Reinsert any remaining copies.",
    fields: [
        {"key":"barcodes","type":"array","label":"Barcodes","placeholder":"1,1,1,2,2,2"}
    ],
    presets: [
        {"name":"Tied counts","input":{"barcodes":[1,1,1,2,2,2]}},
        {"name":"One left","input":{"barcodes":[1,1,1,2,3]}},
        {"name":"Three pairs","input":{"barcodes":[4,5,6,4,5,6]}}
    ],
    randomInput() {
        const x = 1 + roll(5);
        return { barcodes: Array.from({ length: 8 }, (_, i) => x + (i % 2) * 3 + roll(3)) };
    },
    code: `class Solution {
public:
    vector<int> rearrangeBarcodes(vector<int>& barcodes) {
        map<int, int> hit;

        for (int x : barcodes)
            ++ hit[x];

        priority_queue<pair<int, int>> pq;

        for (auto& h : hit)
            pq.push({h.second, h.first});

        int i = 0;

        while (pq.size() > 1)
        {
            auto t = pq.top();
            pq.pop();
            auto s = pq.top();
            pq.pop();

            barcodes[i ++] = t.second;
            barcodes[i ++] = s.second;

            if (-- t.first)
                pq.push(t);

            if (-- s.first)
                pq.push(s);
        }

        if (pq.size())
            barcodes[i] = pq.top().second;

        return barcodes;
    }
};`.split("\n"),
    trace
};
