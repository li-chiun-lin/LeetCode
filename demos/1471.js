import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1471. The k Strongest Values in an Array";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ arr, k }) {
    const show = playback();
    if (k < 1 || k > arr.length || !Number.isInteger(k)) throw Error("Choose k within the array length.");
    const sorted = [...arr].sort((a, b) => a - b);
    const m = Math.floor((arr.length - 1) / 2), median = sorted[m];
    const distances = sorted.map((x, i) => i < m ? median - x : x - median);
    const result = [];
    let i = 0, j = sorted.length - 1;
    const build = () => [
        ["Sorted", sorted, sorted.map((_, p) => p === m ? "indigo" : "neutral")],
        ["Median", [median], ["indigo"]],
        ["Distance", distances, distances.map((_, p) => p === i ? "teal" : p === j ? "brass" : "neutral")],
        ["Bounds", i <= j ? [i, j] : [], ["teal", "brass"]],
        ["Selected", result, result.map(() => "emerald")]
    ];
    show("SORT", "Lower median at index " + m, build);
    while (k--) {
        const left = distances[i], right = distances[j];
        const takeLeft = left > right;
        show("COMPARE", left + (takeLeft ? " > " : left === right ? " = " : " < ") + right +
            (takeLeft ? " → take left" : " → take right"), build);
        result.push(takeLeft ? median - distances[i++] : distances[j--] + median);
        show("SELECT", "Append " + result.at(-1), build);
    }
    return show("COMPLETE", "Selected " + result.length + " strongest values.", build, result);
}

export default {
    id: 1471, title, stageOnly: true,
    subtitle: "Measure distance from the lower median. Take the right endpoint on ties.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,2,3,4,5"},
        {"key":"k","type":"number","label":"Number to select","placeholder":"2"}
    ],
    presets: [
        {"name":"Equal distances","input":{"arr":[1,2,3,4,5],"k":2}},
        {"name":"Lower median","input":{"arr":[6,7,11,7,6,8],"k":5}},
        {"name":"All values","input":{"arr":[-3,0,2],"k":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => roll(19) - 9), k: 1 + roll(6) };
    },
    code: `class Solution {
public:
    vector<int> getStrongest(vector<int>& arr, int k) {
        int n = arr.size();
        vector<int> ret;
        int i = 0;
        int j = n - 1;
        sort(begin(arr), end(arr));
        int m = (n - 1) / 2;
        int am = arr[m];
        for (int i = 0; i < m; ++i)
            arr[i] = am - arr[i];
        for (int i = m; i < n; ++i)
            arr[i] -= am;
        while (k --)
        {
            if (arr[i] > arr[j])
                ret.push_back(am - arr[i ++]);
            else
                ret.push_back(arr[j --] + am);
        }
        return ret;
    }
};`.split("\n"),
    trace
};
