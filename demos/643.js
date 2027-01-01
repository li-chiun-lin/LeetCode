import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({nums, k, i, s, m}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 358, note);
    drawAtelierHeader(svg, {width: w, title: "643. Maximum Average Subarray I", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Window sum", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 6 : 12);
        const start = Math.max(0, Math.min(values.length - count, focus - count + 1));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    row(104, "Index", nums.map((_, j) => j), i, i-k+1, i);
    row(166, "Values", nums, i, i-k+1, i);
    pill(mid/2 + 8, 230, mid - 28, "Sum " + s, "teal");
    pill(1.5*mid - 8, 230, mid - 28, "Best " + m, "brass");
    pill(mid, 275, w - 60, "Best mean · " + m + " / " + k, "indigo");
    pill(mid, 322, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 643,
    title: "643. Maximum Average Subarray I",
    subtitle: "Seed the first k values. Add the entering value and subtract the outgoing one before comparing sums.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"1,12,-5,-6,50,3"},
        {"key":"k","type":"number","label":"Window length","placeholder":"4"}
    ],
    presets: [
        {"name":"Interior peak","input":{"nums":[1,12,-5,-6,50,3],"k":4}},
        {"name":"All negative","input":{"nums":[-7,-2,-4],"k":1}},
        {"name":"Full width","input":{"nums":[8,-2,4],"k":3}}
    ],
    randomInput() {
        const nums = Array.from({length: 8}, () => roll(31) - 15);
        return {nums, k: 1 + roll(nums.length)};
    },
    code: `class Solution {
public:
    double findMaxAverage(vector<int>& nums, int k) {
        int m = 0;
        int s = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < k; ++i)
            s += nums[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        m = s;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = k; i < nums.size(); ++i)
            m = max(m, s += nums[i] - nums[i - k]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return (double)m / k;
    }
};`.split("\n"),
    trace({nums, k}) {
        const {show, finish} = playback();
        if (!Number.isInteger(k) || k < 1 || k > nums.length) throw Error("Invalid window length.");
        let s = 0, i = k - 1;
        for (let j = 0; j < k; ++j) s += nums[j];
        let m = s;
        const snap = () => ({nums, k, i, s, m});
        show("SEED", "Use the first sum as the initial maximum.", snap);
        while (i + 1 < nums.length) {
            ++i;
            s += nums[i] - nums[i-k];
            m = Math.max(m, s);
            show("SLIDE", "Enter " + nums[i] + " · leave " + nums[i-k] + " · sum " + s, snap);
        }
        return finish(m / k, "Maximum average · " + m / k, snap);
    }
};
