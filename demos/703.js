import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "703. Kth Largest Element in a Stream";
const roll = n => Math.floor(Math.random() * n);

function numbers(value) {
    if (Array.isArray(value)) return value;
    const raw = value.trim();
    return JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
}

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, width, mid, pill }, { nodes, size, k, recent }) {
    pill(mid, 94, 334, "Heap size " + size + "   ·   k " + k, size > k ? "crimson" : "indigo");
    const span = Math.min(width - 48, 620);
    const points = nodes.map((_, i) => {
        const level = Math.floor(Math.log2(i + 1)), count = 2 ** level;
        return [mid + ((i + 1.5 - count) / count - 0.5) * span, 144 + 64 * level];
    });
    points.slice(1).forEach(([x, y], i) => {
        const [px, py] = points[Math.floor(i / 2)];
        svg.appendChild(svgEl("line", { x1: px, y1: py, x2: x, y2: y, stroke: TONES.indigo.border, "stroke-width": 2 }));
    });
    nodes.forEach((v, i) => pill(...points[i], 80, v, i ? "neutral" : size > k ? "crimson" : "brass", 40));
    if (!size) pill(mid, 198, 180, "Empty heap");
    pill(mid, 326, 350, (size > 7 ? "Top 3 levels · " : "") + "Returns " + (recent.join(", ") || "—"), "teal");
}

function trace({ k, nums, ops }) {
    if (!Number.isInteger(k) || k < 1) throw Error("Use a positive rank.");
    const heap = [], result = [];
    const show = playback(() => ({ nodes: heap.slice(0, 7), size: heap.length, k, recent: result.slice(-3) }));
    function push(value) {
        let i = heap.length;
        heap.push(value);
        while (i > 0) {
            const parent = Math.floor((i - 1) / 2);
            if (heap[parent] <= value) break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = value;
        show("PUSH", "Insert " + value + " and sift up.");
        if (heap.length <= k) return;
        const min = heap[0], last = heap.pop();
        i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (child + 1 < heap.length && heap[child + 1] < heap[child]) ++child;
            if (last <= heap[child]) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
        show("POP", "Remove minimum " + min + " and restore heap order.");
    }
    for (const x of numbers(nums)) push(x);
    show("READY", "Initial stream processed.");
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^add\(\s*(-?\d+)\s*\)$/.exec(op);
        if (!match) throw Error("Use add(value).");
        push(Number(match[1]));
        result.push(heap[0]);
        show("RETURN", "Rank " + k + " → " + heap[0]);
    }
    return show("COMPLETE", result.length + " additions processed.", result);
}

export default {
    id: 703, title, stageOnly: true,
    subtitle: "Push each value into a min-heap and remove the minimum whenever its size exceeds k.",
    fields: [
        {"key":"k","type":"number","label":"Rank k","placeholder":"3"},
        {"key":"nums","type":"array","label":"Initial stream","placeholder":"4,5,8,2"},
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"add(3); add(5); add(10); add(9); add(4)"}
    ],
    presets: [
        {"name":"Top three","input":{"k":3,"nums":[4,5,8,2],"ops":"add(3); add(5); add(10); add(9); add(4)"}},
        {"name":"Empty start","input":{"k":1,"nums":[],"ops":"add(-3); add(2); add(0)"}},
        {"name":"Duplicates","input":{"k":2,"nums":[5,5],"ops":"add(5); add(6); add(6)"}}
    ],
    randomInput() {
        return { k: 1 + roll(4), nums: Array.from({ length: 4 }, () => roll(20)),
            ops: Array.from({ length: 5 }, () => "add(" + roll(25) + ")").join("; ") };
    },
    code: `class KthLargest {
    priority_queue<int, vector<int>, greater<int>> pq;
    int kk;
public:
    KthLargest(int k, vector<int>& nums) {
        kk = k;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
        {
            pq.push(x);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (pq.size() > k)
                pq.pop();
        }
    }
\x20\x20\x20\x20
    int add(int val) {
        pq.push(val);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (pq.size() > kk)
            pq.pop();
\x20\x20\x20\x20\x20\x20\x20\x20
        return pq.top();
    }
};`.split("\n"),
    trace
};
