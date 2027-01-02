import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1343. Number of Sub-arrays of Size K and Average Greater than or Equal to Threshold";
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

function trace({ arr, k, threshold }) {
    if (!Number.isInteger(k) || k < 1 || k > arr.length || !Number.isInteger(threshold) || !arr.every(Number.isInteger))
        throw Error("Use integers and a window that fits the array.");
    const show = playback(), target = k * threshold;
    let sum = 0, count = 0, left = 0, right = k - 2;
    function build() {
        const start = Math.max(0, right - 9);
        const cells = arr.slice(start, start + 10);
        return [
            ["From " + start, cells, cells.map((_, i) => i + start < left || i + start > right ? "neutral"
                : i + start === left ? "brass" : "teal")],
            ["Window", [left <= right ? left + " … " + right : "empty"]],
            ["Sum", [sum, "Goal " + target], ["teal", "indigo"]],
            ["Matches", [count], ["emerald"]]
        ];
    }
    for (let i = 0; i < k - 1; i++) sum += arr[i];
    show("PRELOAD", "Start with " + (k - 1) + " values. Target sum = " + target, build);
    for (right = k - 1; right < arr.length; right++) {
        sum += arr[right];
        if (sum >= target) count++;
        show("COMPARE", sum + (sum >= target ? " ≥ " : " < ") + target + " · drop " + arr[left] + " next.", build);
        sum -= arr[left++];
    }
    right--;
    return show("COMPLETE", "Qualifying windows · " + count, build, count);
}

export default {
    id: 1343, title, stageOnly: true,
    subtitle: "Compare each window sum with k times the threshold, then remove its leftmost value.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"2,2,2,2,5,5,5,8"},
        {"key":"k","type":"number","label":"Window size","placeholder":"3"},
        {"key":"threshold","type":"number","label":"Minimum average","placeholder":"4"}
    ],
    presets: [
        {"name":"Sliding triples","input":{"arr":[2,2,2,2,5,5,5,8],"k":3,"threshold":4}},
        {"name":"Exact match","input":{"arr":[1,3,5],"k":3,"threshold":3}},
        {"name":"Singles","input":{"arr":[1,4,2],"k":1,"threshold":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => 1 + roll(9)), k: 1 + roll(5), threshold: 2 + roll(6) };
    },
    code: `class Solution {
public:
    int numOfSubarrays(vector<int>& arr, int k, int threshold) {
        threshold *= k;
        int sum = 0;
        int n = arr.size();
        int cnt = 0;

        for (int i = 0; i < k - 1; ++i)
            sum += arr[i];

        for (int i = k - 1; i < n; ++i)
        {
            sum += arr[i];

            if (sum >= threshold)
                ++ cnt;

            sum -= arr[i - (k - 1)];
        }

        return cnt;
    }
};`.split("\n"),
    trace
};
