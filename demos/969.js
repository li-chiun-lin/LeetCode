import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "969. Pancake Sorting";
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
                const left = width === 420 ? 112 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 22;
                    top += Math.ceil(cells.length / cols) * 46 + 8;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 62);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 35, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, cols, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + Math.floor(i / cols) * 46, pitch - 5, String(v), colors[i]));
                }
                drawPill(svg, width / 2, top + 38, width - 32, 44, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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
    const a = arr.slice(), flips = [], show = playback();
    if (new Set(a).size !== a.length || !a.every(x => Number.isInteger(x) && x >= 1 && x <= a.length))
        throw Error("Enter a permutation of 1 through n.");
    let i = a.length, k = 0, before = a;
    function build() {
        const indices = a.map((_, j) => j).filter(j => a.length <= 16 || j < 4 ||
            Math.abs(j - k) <= 2 || Math.abs(j - i) <= 2 || j >= a.length - 2);
        const colors = indices.map(j => j >= i ? "emerald" : j < k ? "brass" : "neutral");
        return { rows: [
            ...(a.length > 16 ? [["Index", indices]] : []),
            ["Before", indices.map(j => before[j]), colors],
            ["After", indices.map(j => a[j]), colors],
            [flips.length > 12 ? "Last 12" : "Flips", flips.slice(-12), flips.slice(-12).map(() => "teal")]
        ] };
    }
    function flip(size) {
        k = size;
        before = a.slice();
        flips.push(k);
        for (let l = 0, r = k - 1; l < r; ++l, --r) [a[l], a[r]] = [a[r], a[l]];
        show("FLIP " + k, k === i ? "Place " + i + " at the end of the active prefix." : "Bring " + i + " to the front.", build);
    }
    for (; i > 0; --i) {
        if (a[i - 1] === i) {
            before = a;
            k = 0;
            show("KEEP", i + " is already in place.", build);
            continue;
        }
        const j = a.indexOf(i);
        if (j !== 0) flip(j + 1);
        flip(i);
    }
    before = a;
    return show("COMPLETE", "Sorted in " + flips.length + " flips.", build, flips);
}

export default {
    id: 969, title, stageOnly: true,
    subtitle: "Bring the largest unsorted pancake to the front, then flip it into place.",
    fields: [
        {"key":"arr","type":"array","label":"Permutation","placeholder":"3,2,4,1"}
    ],
    presets: [
        {"name":"Two flips","input":{"arr":[3,2,4,1]}},
        {"name":"Sorted","input":{"arr":[1,2,3]}},
        {"name":"Reverse","input":{"arr":[5,4,3,2,1]}}
    ],
    randomInput() {
        const arr = [];
        for (let i = 1; i <= 7; ++i) arr.splice(roll(i), 0, i);
        return { arr };
    },
    code: `class Solution {
public:
    vector<int> pancakeSort(vector<int>& arr) {
        int n = arr.size();
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n; i > 0; --i)
        {
            if (arr[i - 1] == i)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (j < i)
            {
                if (arr[j] == i)
                    break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ++ j;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (j != 0)
            {
                ret.push_back(j + 1);
                reverse(begin(arr), begin(arr) + j + 1);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret.push_back(i);
            reverse(begin(arr), begin(arr) + i);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
