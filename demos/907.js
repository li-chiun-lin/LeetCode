import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "907. Sum of Subarray Minimums";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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

function trace({ arr }) {
    if (!arr.length || arr.some(v => !Number.isInteger(v) || v < 1 || v > 30000))
        throw Error("Use integers from 1 to 30000.");
    const n = arr.length, show = playback(), left = [], right = [];
    const prev = arr.map((_, i) => i + 1), next = arr.map((_, i) => n - i);
    let i = 0, sum = 0;
    function build() {
        const start = Math.max(0, i - 6);
        const values = arr.slice(start, start + 8);
        const colors = values.map((_, j) => start + j === i ? "brass" : "neutral");
        return [
            ["Index", values.map((_, j) => start + j), colors],
            ["Values", values, colors],
            ["Prev", prev.slice(start, start + 8), colors],
            ["Next", next.slice(start, start + 8), colors],
            ["Left stk", left.slice(-8)], ["Right stk", right.slice(-8)],
            ["Sum", [sum], ["emerald"]]
        ];
    }
    show("INITIALIZE", "Default distances extend to both edges.", build);
    for (; i < n; ++i) {
        while (left.length && arr[left.at(-1)] > arr[i]) left.pop();
        if (left.length) prev[i] = i - left.at(-1);
        left.push(i);
        show("LEFT REACH", "Previous ≤ boundary gives " + prev[i] + " starts.", build);
        while (right.length && arr[right.at(-1)] > arr[i]) {
            const k = right.pop();
            next[k] = i - k;
            show("RIGHT REACH", "First smaller value for index " + k + " · " + next[k] + " ends.", build);
        }
        right.push(i);
        show("PUSH", "Index " + i + " awaits a strictly smaller value.", build);
    }
    for (i = 0; i < n; ++i) {
        const term = arr[i] * prev[i] * next[i];
        sum = (sum + term) % 1000000007;
        show("CONTRIBUTE", arr[i] + " × " + prev[i] + " × " + next[i] + " = " + term, build);
    }
    return show("COMPLETE", "Sum of minima modulo 10⁹ + 7.", () => [
        ["Terms", [n]], ["Sum", [sum], ["emerald"]]
    ], sum);
}

export default {
    id: 907, title, stageOnly: true,
    subtitle: "Use two stacks of indices to find each minimum’s left and right reach. Equal values stay on both stacks.",
    fields: [
        { key: "arr", type: "array", label: "Positive integers", placeholder: "3,1,2,4" }
    ],
    presets: [
        { name: "Valley", input: {"arr":[3,1,2,4]} },
        { name: "Equal minima", input: {"arr":[2,2,1,1]} },
        { name: "Late drop", input: {"arr":[11,81,94,43,3]} }
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    int sumSubarrayMins(vector<int>& arr) {
        int n = arr.size();
        stack<int> sta_prv, sta_nxt;
        vector<int> prev(n), next(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            prev[i] = i + 1;
            next[i] = n - i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            while (sta_prv.size() && arr[sta_prv.top()] > arr[i])
                sta_prv.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (sta_prv.size())
                prev[i] = i - sta_prv.top();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            sta_prv.push(i);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (sta_nxt.size() && arr[sta_nxt.top()] > arr[i])
            {
                next[sta_nxt.top()] = i - sta_nxt.top();
                sta_nxt.pop();
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            sta_nxt.push(i);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        long long ans = 0;
        int mod = 1e9 + 7;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            ans = (ans + (long long)arr[i] * prev[i] * next[i]) % mod;

        return ans;
    }
};`.split("\n"),
    trace
};
