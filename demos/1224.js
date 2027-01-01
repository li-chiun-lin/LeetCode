import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1224. Maximum Equal Frequency";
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
                const height = 345;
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


function plot(svg, width, pill, { values, index, f, reached, c, length, ans }) {
    strip(width, pill, values, index, i => i < index ? "teal" : "neutral");
    const mid = width / 2;
    pill(mid - 95, 151, 174, "Frequency " + f, "indigo");
    pill(mid + 95, 151, 174, "Reached " + reached, "teal");
    pill(mid, 204, width - 64, f + " × " + reached + " = " + c + "  ·  prefix " + length, "brass");
    pill(mid, 253, 224, "Best length " + ans, "emerald");
}

function trace({ nums }) {
    const show = playback(), cnt = new Map(), freq = new Map();
    let ans = 0, build;
    for (let i = 0; i < nums.length; i++) {
        const x = nums[i], f = (cnt.get(x) ?? 0) + 1;
        cnt.set(x, f);
        // A value still counts toward every lower frequency it has reached.
        const reached = (freq.get(f) ?? 0) + 1;
        freq.set(f, reached);
        const c = reached * f;
        const start = Math.max(0, i - 5);
        build = () => ({ values: nums.slice(start, start + 12), index: i - start, f, reached, c, length: i + 1, ans });
        if (c === i + 1 && i < nums.length - 1) {
            ans = i + 2;
            show("LOOK AHEAD", "Equal counts · remove the next value.", build);
        } else if (c === i) {
            ans = i + 1;
            show("ONE EXTRA", "One removal balances this prefix.", build);
        } else show("SCAN", "Neither prefix test passes.", build);
    }
    return show("COMPLETE", "Longest valid prefix · " + ans, build, ans);
}

export default {
    id: 1224, title, stageOnly: true,
    subtitle: "Count how many distinct values have reached each frequency. Test their product against the prefix length.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"2,2,1,1,5,3,3,5"}
    ],
    presets: [
        {"name":"One outlier","input":{"nums":[2,2,1,1,5,3,3,5]}},
        {"name":"One value","input":{"nums":[4,4,4]}},
        {"name":"All distinct","input":{"nums":[1,2,3,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 + roll(8) }, () => 1 + roll(4)) };
    },
    code: `class Solution {
public:
    int maxEqualFreq(vector<int>& nums) {
        map<int, int> cnt, freq;
        int ans = 0;
        int n = size(nums);

        for (int i = 0; i < n; ++i)
        {
            int f = ++ cnt[nums[i]];
            ++ freq[f];

            int c = freq[f] * f;

            if (c == i + 1 && i < n - 1)
                ans = i + 2;
            else if (c == i)
                ans = i + 1;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
