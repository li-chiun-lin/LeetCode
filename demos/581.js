import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "581. Shortest Unsorted Continuous Subarray";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Mismatch bounds", {...TONES.indigo, fontSize: 14});
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function trace({nums}) {
    check(Array.isArray(nums) && nums.every(Number.isInteger), "Enter integers.");
    const show = playback(), vec = [...nums].sort((a,b) => a-b);
    let s = nums.length, e = 0;
    function frame(i = -1) {
        const start = Math.max(0, i-7);
        const cells = nums.slice(start,start+8), indices = cells.map((_,j) => j+start);
        const range = indices.filter(k => k >= s && k <= e).map(k => k-start);
        return {rows: [["Index", indices, i-start], ["Input", cells, i-start, range],
            ["Sorted", vec.slice(start,start+8), i-start, range],
            ["Bounds", s <= e && nums.length ? ["s = "+s, "e = "+e] : ["No mismatch"]]]};
    }
    for (let i = 0; i < nums.length; i++) {
        if (nums[i] !== vec[i]) {
            s = Math.min(s,i);
            e = Math.max(e,i);
        }
        show(nums[i] === vec[i] ? "MATCH" : "EXPAND", "Index " + i + " compares " + nums[i] + " with " + vec[i] + ".", () => frame(i));
    }
    const length = nums.length && s <= e ? e-s+1 : 0;
    return show("COMPLETE", length ? e + " − " + s + " + 1 = " + length : "Already sorted. Length = 0.", () => frame(), length);
}

export default {
    id: 581, title, stageOnly: true,
    subtitle: "Compare with a sorted copy and expand the interval between mismatches.",
    fields: [
        {"key":"nums","label":"nums","type":"array","placeholder":"2,6,4,8,10,9,15"}
    ],
    presets: [
        {"name":"Interior","input":{"nums":[2,6,4,8,10,9,15]}},
        {"name":"Sorted","input":{"nums":[1,2,3,4]}},
        {"name":"Duplicates","input":{"nums":[1,3,2,2,2]}},
        {"name":"Reverse","input":{"nums":[5,4,3,2,1]}}
    ],
    randomInput() {
        return {nums: Array.from({length: 7}, () => roll(15)-7)};
    },
    code: `class Solution {
public:
    int findUnsortedSubarray(vector<int>& nums) {
        int n = nums.size();
        vector<int> vec = nums;
        int s = n;
        int e = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(vec.begin(), vec.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            if (nums[i] != vec[i])
            {
                s = min(s, i);
                e = max(e, i);
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return s <= e ? e - s + 1 : 0;
    }
};`.split("\n"),
    trace: trace
};
