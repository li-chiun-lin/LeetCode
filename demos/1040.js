import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1040. Moving Stones Until Consecutive II";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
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
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

function plot(svg, width, { s, left, right, cost }) {
    const start = Math.max(0, right - 6), row = s.slice(start, start + 7);
    const pitch = Math.min(100, (width - 56) / row.length);
    row.forEach((v, i) => {
        const x = width / 2 + (i - (row.length - 1) / 2) * pitch, j = start + i;
        pill(svg, x, 110, pitch - 4, j === left && j === right ? "L/R" : j === left ? "L" : j === right ? "R" : j, "indigo");
        pill(svg, x, 157, pitch - 4, v, j >= left && j <= right ? "brass" : "neutral");
    });
    pill(svg, width / 2, 226, width - 84, "Inside " + (right-left+1) + " / " + s.length + "   ·   Cost " + cost, "teal");
}

function trace({ stones }) {
    const show = playback(), s = [...stones].sort((a,b) => a-b), n = s.length;
    if (n < 3 || new Set(s).size !== n) throw Error("Use at least three distinct positions.");
    const max = Math.max(s[n-1] - s[1], s[n-2] - s[0]) - n + 2;
    let min = n, best;
    for (let left = 0, right = 0; right < n; right++) {
        while (s[right] - s[left] >= n) left++;
        const count = right - left + 1;
        const packed = count === n - 1 && s[right] - s[left] + 1 === n - 1;
        const cost = packed ? 2 : n - count;
        const state = { s, left, right, cost };
        if (cost < min) {
            min = cost;
            best = state;
        }
        show(packed ? "PACKED RUN" : "WINDOW", packed ? "Filling the end directly would leave an endpoint." :
            "Move the stones outside this window.", "Minimum " + min, () => state);
    }
    return show("COMPLETE", "Maximum uses the wider span after dropping one end.", "Min " + min + " · Max " + max, () => best, [min,max]);
}

export default {
    id: 1040, title, stageOnly: true,
    subtitle: "Slide a window of n positions over the sorted stones.",
    fields: [
        {"key":"stones","type":"array","label":"Stone positions","placeholder":"7,4,9"}
    ],
    presets: [
        {"name":"Single gap","input":{"stones":[7,4,9]}},
        {"name":"Packed prefix","input":{"stones":[1,2,3,4,10]}},
        {"name":"Scattered","input":{"stones":[6,5,4,3,10,12]}}
    ],
    randomInput() {
        let x = 0;
        return { stones: Array.from({ length: 6 }, () => x += 1 + roll(4)) };
    },
    code: `class Solution {
public:
    vector<int> numMovesStonesII(vector<int>& stones) {
        int n = size(stones);

        sort(begin(stones), end(stones));

        int ma = max(stones[n - 1] - stones[1], stones[n - 2] - stones[0]) - n + 2;
        int mi = n;

        for (int left = 0, right = 0; right < n; ++ right)
        {
            while (stones[right] - stones[left] >= n)
                ++ left;

            if (right - left + 1 == n - 1 && stones[right] - stones[left] + 1 == n - 1)
                mi = min(mi, 2);
            else
                mi = min(mi, n - (right - left + 1));
        }

        return {mi, ma};
    }
};`.split("\n"),
    trace
};
