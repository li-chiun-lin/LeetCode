import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1383. Maximum Performance of a Team";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ n, speed, efficiency, k }) {
    if (n !== speed.length || n !== efficiency.length || k < 1 || k > n) throw Error("Check array lengths and team limit.");
    const show = playback(), heap = [];
    const workers = speed.map((s, i) => [efficiency[i], s]).sort(([a, b], [c, d]) => c - a || d - b);
    let sum = 0n, best = 0n;
    function rows(i, product) {
        const colors = workers.map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral");
        return [["Efficiency", workers.map(w => w[0]), colors], ["Speed", workers.map(w => w[1]), colors],
            ["Heap", heap, ["brass"]], ["Sum", [String(sum)]], ["Product", [product ?? "—"]],
            ["Best", [String(best)], ["emerald"]]];
    }
    for (const [i, [eff, s]] of workers.entries()) {
        if (i >= k && s <= heap[0]) {
            show("SKIP", s + " cannot improve the minimum speed.", rows(i));
            continue;
        }
        sum += BigInt(s) - BigInt(i < k ? 0 : heap[0]);
        const product = sum * BigInt(eff);
        if (product > best) best = product;
        if (i < k) {
            let pos = heap.length;
            heap.push(s);
            while (pos > 0) {
                const p = (pos - 1) >> 1;
                if (heap[p] <= s) break;
                heap[pos] = heap[p];
                pos = p;
            }
            heap[pos] = s;
        } else {
            let pos = 0;
            while (2 * pos + 1 < k) {
                let child = 2 * pos + 1;
                if (child + 1 < k && heap[child + 1] < heap[child]) child++;
                if (heap[child] >= s) break;
                heap[pos] = heap[child];
                pos = child;
            }
            heap[pos] = s;
        }
        show(i < k ? "ADD" : "REPLACE MIN", sum + " × " + eff + " = " + product, rows(i, String(product)));
    }
    const result = Number(best % 1000000007n);
    return show("COMPLETE", "Best modulo 1,000,000,007 = " + result, rows(n), result);
}

export default {
    id: 1383, title, stageOnly: true,
    subtitle: "Scan by descending efficiency. Keep up to k speeds in a min-heap and compare products before taking the modulus.",
    fields: [
        {"key":"n","type":"number","label":"Engineers","placeholder":"6"},
        {"key":"speed","type":"array","label":"Speeds","placeholder":"2,10,3,1,5,8"},
        {"key":"efficiency","type":"array","label":"Efficiencies","placeholder":"5,4,3,9,7,2"},
        {"key":"k","type":"number","label":"Team limit","placeholder":"2"}
    ],
    presets: [
        {"name":"Swap slowest","input":{"n":6,"speed":[2,10,3,1,5,8],"efficiency":[5,4,3,9,7,2],"k":2}},
        {"name":"Equal efficiency","input":{"n":4,"speed":[2,5,1,4],"efficiency":[6,6,6,6],"k":3}},
        {"name":"Modulo","input":{"n":2,"speed":[100000,90000],"efficiency":[100000000,99999999],"k":2}}
    ],
    randomInput() {
        const n = 6, values = () => Array.from({ length: n }, () => 1 + roll(10));
        return { n, speed: values(), efficiency: values(), k: 1 + roll(4) };
    },
    code: `class Solution {
public:
    int maxPerformance(int n, vector<int>& speed, vector<int>& efficiency, int k) {
        priority_queue<int, vector<int>, greater<>> pq;
        vector<pair<int, int>> worker(n);
        int mod = 1e9 + 7;

        for (int i = 0; i < n; ++i)
            worker[i] = {efficiency[i], speed[i]};

        sort(begin(worker), end(worker), greater<>());

        long ret = 0;
        long sum = 0;
        long lb = INT_MAX;

        for (int i = 0; i < k; ++i)
        {
            sum += worker[i].second;
            lb = worker[i].first;
            ret = max(ret, sum * lb);

            pq.push(worker[i].second);
        }

        for (int i = k; i < n; ++i)
        {
            if (worker[i].second <= pq.top())
                continue;

            sum += worker[i].second - pq.top();
            lb = worker[i].first;
            ret = max(ret, sum * lb);

            pq.pop();
            pq.push(worker[i].second);
        }

        return ret % mod;
    }
};`.split("\n"),
    trace
};
