import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "857. Minimum Cost to Hire K Workers";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { rows }, pill) {
    const left = width === 420 ? 114 : 178;
    rows.forEach(([label, values, tones = []], r) => {
        const y = 180 + (r - (rows.length - 1) / 2) * 52;
        pill((left + 24) / 2, y, left - 34, label, "indigo", 28);
        const pitch = (width - left - 26) / (values.length || 1);
        if (!values.length) pill(left + 28, y, 52, "∅");
        values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
    });
}


const fmt = x => x === Number.MAX_VALUE ? "—" : Number(x.toFixed(5));

function trace({ quality, wage, k }) {
    if (quality.length !== wage.length || !Number.isInteger(k) || k < 1 || k > quality.length ||
        ![...quality, ...wage].every(x => Number.isInteger(x) && x > 0)) throw Error("Use positive pairs and a valid group size.");
    const workers = quality.map((q, i) => [wage[i] / q, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const show = playback(), heap = [];
    let sum = 0, best = Number.MAX_VALUE, rate = 0, cost = null;
    function build() {
        return { metric: "Heap " + heap.length + " / " + k, rows: [
            ["Rate", [fmt(rate)], ["brass"]],
            [heap.length > 5 ? "First 5" : "Heap", heap.slice(0, 5), ["brass"]],
            ["Quality", [sum], ["indigo"]],
            ["Cost", ["Now " + (cost == null ? "—" : fmt(cost)), "Best " + fmt(best)], ["teal", "emerald"]]
        ] };
    }
    for (const [r, q] of workers) {
        rate = r;
        cost = null;
        sum += q;
        let i = heap.length;
        while (i > 0) {
            const parent = Math.floor((i - 1) / 2);
            if (heap[parent] >= q) break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = q;
        show("PUSH", "Add quality " + q + " · gold marks the maximum.", build);
        if (heap.length > k) {
            const max = heap[0], last = heap.pop();
            sum -= max;
            i = 0;
            while (2 * i + 1 < heap.length) {
                let child = 2 * i + 1;
                if (heap[child + 1] > heap[child]) ++child;
                if (heap[child] <= last) break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
            show("POP", "Remove the largest quality · " + max, build);
        }
        if (heap.length === k) {
            cost = sum * r;
            best = Math.min(best, cost);
            show("COMPARE", "Group cost = quality sum × current rate", build);
        }
    }
    return show("COMPLETE", "Minimum cost · " + fmt(best), build, best);
}

export default {
    id: 857, title, stageOnly: true,
    subtitle: "Visit workers by increasing pay ratio and keep the k smallest qualities in a max-heap.",
    fields: [
        { key: "quality", type: "array", label: "Quality" },
        { key: "wage", type: "array", label: "Minimum wages" },
        { key: "k", type: "number", label: "Group size" }
    ],
    presets: [
        { name: "Replace largest", input: {"quality":[10,20,5],"wage":[70,50,30],"k":2} },
        { name: "Fractional rate", input: {"quality":[3,1,10,10,1],"wage":[4,8,2,2,7],"k":3} },
        { name: "Equal rates", input: {"quality":[6,4,2],"wage":[12,8,4],"k":1} }
    ],
    randomInput() {
        const sample = () => Array.from({ length: 6 }, () => 1 + roll(30));
        return { quality: sample(), wage: sample(), k: 1 + roll(6) };
    },
    code: `class Solution {
public:
    double mincostToHireWorkers(vector<int>& quality, vector<int>& wage, int k) {
        vector<pair<double, int>> workers;
        double ans = DBL_MAX;
        double sum = 0;
        priority_queue<int> pq;

        for (int i = 0; i < size(quality); ++i)
            workers.push_back({(double)wage[i] / quality[i], quality[i]});

        sort(begin(workers), end(workers));

        for (auto& [r, q] : workers)
        {
            pq.push(q);
            sum += q;

            if (pq.size() > k)
            {
                sum -= pq.top();
                pq.pop();
            }

            if (pq.size() == k)
                ans = min(ans, sum * r);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
