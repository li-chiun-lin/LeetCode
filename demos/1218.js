import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, drawArrowSegment } from "../site/atelier_svg.js";

const title = "1218. Longest Arithmetic Subsequence of Given Difference";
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
                const height = 314;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function strip(width, pill, values, index, colors) {
    const count = Math.min(values.length, width === 420 ? 6 : 12);
    const start = Math.max(0, Math.min(index - Math.floor(count / 2), values.length - count));
    const pitch = Math.min(88, (width - 32) / count);
    for (let j = 0; j < count; j++) {
        const i = start + j;
        pill(width / 2 + (j - (count - 1) / 2) * pitch, 92, pitch - 5, values[i],
            i === index ? "brass" : colors(i));
    }
}


function plot(svg, width, pill, { values, index, x, prev, length, best }) {
    strip(width, pill, values, index, i => i < index ? "teal" : "neutral");
    const mid = width / 2, offset = width * 0.24;
    pill(mid - offset, 158, offset * 1.55, "dp[" + prev + "]", "indigo");
    pill(mid + offset, 158, offset * 1.55, "dp[" + x + "]", "brass");
    pill(mid - offset, 205, 98, length - 1, "indigo");
    pill(mid + offset, 205, 98, length, "teal");
    drawArrowSegment(svg, [mid - offset + 55, 205], [mid + offset - 55, 205], TONES.teal.border);
    pill(mid, 158, 38, "+1", "teal");
    if (best !== null) pill(95, 33, 150, "Best " + best, "emerald");
}

function trace({ arr, difference }) {
    const show = playback(), dp = new Map();
    let last;
    for (let i = 0; i < arr.length; i++) {
        const x = arr[i], prev = x - difference;
        if (!dp.has(prev)) dp.set(prev, 0);
        const length = 1 + dp.get(prev);
        dp.set(x, length);
        last = { values: arr.slice(Math.max(0, i - 11), i + 1), index: Math.min(i, 11), x, prev, length, best: null };
        show("EXTEND", "Look up " + x + " − (" + difference + ") = " + prev, () => last);
    }
    let best = 0, winner;
    for (const [x, length] of dp) {
        best = Math.max(best, length);
        if (length) {
            last = { values: [x], index: 0, x, prev: x - difference, length, best };
            if (length === best) winner = last;
            show("MAXIMUM", "Chain ending at " + x + " has length " + length, () => last);
        }
    }
    return show("COMPLETE", "Longest subsequence · " + best, () => winner, best);
}

export default {
    id: 1218, title, stageOnly: true,
    subtitle: "Extend the chain ending at x − difference, then scan the stored lengths.",
    fields: [
        {"key":"arr","type":"array","label":"Sequence","placeholder":"1,2,3,4"},
        {"key":"difference","type":"number","label":"Difference","placeholder":"1"}
    ],
    presets: [
        {"name":"Ascending","input":{"arr":[1,2,3,4],"difference":1}},
        {"name":"Descending","input":{"arr":[1,5,7,8,5,3,4,2,1],"difference":-2}},
        {"name":"Repeated","input":{"arr":[3,1,3,3],"difference":0}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 10 }, () => roll(10) - 4), difference: roll(7) - 3 };
    },
    code: `class Solution {
public:
    int longestSubsequence(vector<int>& arr, int difference) {
        unordered_map<int, int> dp;
        int ret = 0;

        for (int x : arr)
            dp[x] = 1 + dp[x - difference];

        for (auto& p : dp)
            ret = max(ret, p.second);

        return ret;
    }
};`.split("\n"),
    trace
};
