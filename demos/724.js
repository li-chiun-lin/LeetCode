import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "724. Find Pivot Index";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ mid, width, pill }, { nums, total, i, left, right }) {
    const start = Math.max(0, Math.min(i - 3, nums.length - 7));
    const cells = nums.slice(start, start + 7), pitch = Math.min(100, (width - 54) / cells.length);
    pill(mid, 99, 212, "Total = " + total, "indigo");
    cells.forEach((v, j) => {
        const k = start + j, x = mid + (j - (cells.length - 1) / 2) * pitch;
        pill(x, 154, pitch - 4, k, k === i ? "brass" : "neutral", 26);
        pill(x, 202, pitch - 4, v, k === i ? "brass" : k < i ? "teal" : "indigo", 44);
    });
    pill(mid * .5, 278, mid - 54, "Left " + left, "teal");
    pill(mid, 278, 42, left === right ? "=" : "≠", left === right ? "emerald" : "crimson");
    pill(mid * 1.5, 278, mid - 54, "Right " + right, "indigo");
}

function trace({ nums }) {
    const show = playback();
    const total = nums.reduce((a, b) => a + b, 0);
    let left = 0, right = total, i = 0;
    const snapshot = () => ({ nums, total, left, right, i });
    for (; i < nums.length; left += nums[i], ++i) {
        right = total - nums[i] - left;
        show("COMPARE", "Right = " + total + " − (" + nums[i] + ") − (" + left + ")", snapshot);
        if (left === right) return show("COMPLETE", "First balance at index " + i, snapshot, i);
    }
    // Keep the last comparison visible after the loop advances.
    if (i) left -= nums[--i];
    return show("COMPLETE", "No pivot found · return −1.", snapshot, -1);
}

export default {
    id: 724, title, stageOnly: true,
    subtitle: "Compare the running left sum with the remaining total before adding each value.",
    fields: [
        {"key":"nums","label":"Numbers","type":"array","placeholder":"1,7,3,6,5,6"}
    ],
    presets: [
        {"name":"Interior pivot","input":{"nums":[1,7,3,6,5,6]}},
        {"name":"Left edge","input":{"nums":[2,1,-1]}},
        {"name":"No pivot","input":{"nums":[1,2,3]}}
    ],
    randomInput() {
        const a = Array.from({ length: 3 }, () => roll(11) - 5);
        return { nums: [...a, roll(9), ...a.reverse()] };
    },
    code: `class Solution {
public:
    int pivotIndex(vector<int>& nums) {
        int total = accumulate(begin(nums), end(nums), 0);

        for (int i = 0, acc = 0; i < nums.size(); acc += nums[i], ++i)
            if (total - nums[i] - acc == acc)
                return i;

        return -1;
    }
};`.split("\n"),
    trace
};
