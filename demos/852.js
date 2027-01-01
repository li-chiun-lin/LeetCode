import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "852. Peak Index in a Mountain Array";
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

function plot(svg, width, { bars, start, l, r, m, binary, done }, pill) {
    const pitch = (width - 60) / bars.length;
    const max = Math.max(1, ...bars);
    bars.forEach((v, k) => {
        const i = start + k, x = 30 + (k + 0.5) * pitch;
        const tone = i === m ? (done ? "emerald" : "brass") :
            !done && (i === m + 1 || (!binary && i === m - 1)) ? "teal" :
            i >= l && i <= r ? "indigo" : "neutral";
        const h = 8 + 116 * v / max, w = Math.min(78, pitch - 6);
        drawCard(svg, x - w / 2, 234 - h, w, h, TONES[tone].border, 2, TONES[tone].fill, 4);
        pill(x, 214 - h, w + 2, v, tone, 26);
        pill(x, 260, w, i, i === m ? tone : "neutral", 24);
    });
}

function trace({ arr }, binary) {
    if (arr.length < 3 || !arr.every(v => Number.isInteger(v) && v >= 0)) throw Error("Enter a mountain of at least three heights.");
    const show = playback();
    let l = 0, r = arr.length - 1, m = 1;
    function build(done = false) {
        const count = arr[m] >= 1e6 ? 5 : 7;
        const start = Math.max(0, Math.min(m - Math.floor(count / 2), arr.length - count));
        return { metric: binary ? "[" + l + ", " + r + "]" : "Index " + m,
            bars: arr.slice(start, start + count), start, l, r, m, binary, done };
    }
    if (binary) {
        while (l < r) {
            m = l + Math.floor((r - l) / 2);
            const rising = arr[m] < arr[m + 1];
            show("SLOPE", rising ? "Rising · move left bound to " + (m + 1) : "Falling · move right bound to " + m, build);
            if (rising) l = m + 1;
            else r = m;
        }
        m = l;
    } else {
        for (; m < r; ++m) {
            const peak = arr[m - 1] < arr[m] && arr[m] > arr[m + 1];
            show("NEIGHBORS", peak ? "Both neighbors are lower." : "Continue to the next interior index.", build);
            if (peak) break;
        }
        if (m === r) m = -1;
    }
    return show("COMPLETE", "Peak index · " + m, () => build(true), m);
}

export default {
    id: 852, title, stageOnly: true,
    subtitle: "Inspect both neighbors or halve the search interval using the slope.",
    fields: [
        { key: "arr", type: "array", label: "Mountain heights" }
    ],
    presets: [
        { name: "Short climb", input: {"arr":[0,2,1,0]} },
        { name: "Late peak", input: {"arr":[1,3,5,8,12,4]} },
        { name: "Symmetric", input: {"arr":[0,2,6,9,6,2,0]} }
    ],
    randomInput() {
        const peak = 1 + roll(7);
        return { arr: Array.from({ length: 9 }, (_, i) => 10 - Math.abs(i - peak)) };
    },
    approaches: [{
        name: "C++ · Linear scan",
        code: `class Solution {
public:
    int peakIndexInMountainArray(vector<int>& arr) {
        for (int i = 1; i < arr.size() - 1; ++i)
            if (arr[i - 1] < arr[i] && arr[i] > arr[i + 1])
                return i;
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Binary search",
        code: `class Solution {
public:
    int peakIndexInMountainArray(vector<int>& arr) {
        int l = 0;
        int r = arr.size() - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (l < r)
        {
            int m = l + (r - l) / 2;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (arr[m] < arr[m + 1])
                l = m + 1;
            else
                r = m;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return l;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
