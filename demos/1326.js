import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1326. Minimum Number of Taps to Open to Water a Garden";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 408;
                const svg = createAtelierCanvas(width, height, note);
                plot(svg, width, state);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, { n, left, right, i, cover }) {
    const x = v => 64 + (width - 100) * Math.max(0, Math.min(1, v / n));
    function bar(a, b, y, tone) {
        svg.appendChild(svgEl("line", { x1: x(a), x2: x(b), y1: y, y2: y,
            stroke: tone.border, "stroke-width": 8, "stroke-linecap": "round" }));
    }
    bar(0, n, 80, TONES.neutral);
    bar(0, right, 80, TONES.brass);
    bar(0, left, 80, TONES.teal);
    const ticks = Math.min(width === 420 ? 5 : 8, n);
    for (let j = 0; j <= ticks; j++) {
        const v = Math.round(j * n / ticks);
        drawPill(svg, x(v), 105, 34, 22, v, { ...TONES.neutral, fontFamily: FONT_MONO });
    }
    const start = Math.max(0, Math.min(i - 4, cover.length - 8));
    cover.slice(start, start + 8).forEach(([a, b], j) => {
        const tone = start + j === i - 1 ? TONES.brass : start + j < i ? TONES.indigo : TONES.neutral;
        const y = 137 + j * 27;
        drawPill(svg, 30, y, 44, 21, (a + b) / 2, tone);
        bar(a, b, y, tone);
    });
}

function trace({ n, ranges }) {
    if (!Number.isInteger(n) || n < 1 || !Array.isArray(ranges) || ranges.length !== n + 1
        || !ranges.every(x => Number.isInteger(x) && x >= 0)) throw Error("Enter n + 1 nonnegative tap radii.");
    const cover = ranges.map((r, i) => [i - r, i + r]);
    cover.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const show = playback();
    let left = 0, right = 0, i = 0, count = 0;
    const build = () => ({ caption: "Open taps · " + count, n, left, right, i, cover });
    while (left < n && i <= n) {
        while (i <= n && cover[i][0] <= left) {
            const [a, b] = cover[i++];
            right = Math.max(right, b);
            show("SCAN", "Tap " + (a + b) / 2 + " covers [" + a + ", " + b + "]. Best reach · " + right, build);
        }
        if (right <= left) return show("GAP", "Cannot extend past " + left + ". Return −1.", build, -1);
        left = right;
        count++;
        show("EXTEND", "Water the prefix through " + Math.min(n, left) + ".", build);
    }
    return show("COMPLETE", "Minimum open taps · " + count, build, count);
}

export default {
    id: 1326, title, stageOnly: true,
    subtitle: "Sort tap intervals and extend the covered prefix as far as possible at each turn.",
    fields: [
        {"key":"n","type":"number","label":"Garden length","placeholder":"5"},
        {"key":"ranges","type":"array","label":"Tap radii","placeholder":"3,4,1,1,0,0"}
    ],
    presets: [
        {"name":"One tap","input":{"n":5,"ranges":[3,4,1,1,0,0]}},
        {"name":"Gap","input":{"n":3,"ranges":[0,0,0,0]}},
        {"name":"Relay","input":{"n":7,"ranges":[1,2,1,0,2,1,0,1]}}
    ],
    randomInput() {
        const n = 5 + roll(5);
        return { n, ranges: Array.from({ length: n + 1 }, () => roll(3)) };
    },
    code: `class Solution {
public:
    int minTaps(int n, vector<int>& ranges) {
        vector<pair<int, int>> cover(n + 1);

        for (int i = 0; i <= n; ++i)
            cover[i] = {i - ranges[i], i + ranges[i]};

        sort(begin(cover), end(cover));

        int ret = 0;
        int left = 0;
        int right = 0;
        int i = 0;

        while (left < n && i <= n)
        {
            while (i <= n && cover[i].first <= left)
                right = max(right, cover[i ++].second);

            if (right <= left)
                return -1;

            left = right;
            ++ ret;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
