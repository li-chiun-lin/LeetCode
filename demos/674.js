import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill } from "../site/atelier_svg.js";

const title = "674. Longest Continuous Increasing Subsequence";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {nums, i, len, ret, start}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const pitch = Math.min(110, (width - 48) / Math.max(1, nums.length));
    const x = k => mid + (k - (nums.length - 1) / 2) * pitch;
    pill(mid, 102, 350, "run = " + len + "    saved = " + ret, "indigo");
    nums.forEach((v, k) => {
        const index = start + k;
        const tone = index === i ? "brass" : index > i - len && index <= i ? "teal" : "neutral";
        if (k) pill(x(k) - pitch / 2, 247, 36, nums[k-1] < v ? "<" : "≥", nums[k-1] < v ? "teal" : "crimson");
        pill(x(k), 303, pitch - 4, index);
        pill(x(k), 188, pitch - 4, v, tone);
    });
    pill(mid, 142, 200, "Values · index below");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 674,
    title,
    subtitle: "Extend a strictly rising run or record its length and restart.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Integer sequence","type":"array","placeholder":"1,3,5,4,7"}
    ],
    presets: [
        {"name":"Two rises","input":{"nums":[1,3,5,4,7]}},
        {"name":"Plateau","input":{"nums":[2,2,2,2,2]}},
        {"name":"Late peak","input":{"nums":[5,3,1,2,4,6]}},
        {"name":"Singleton","input":{"nums":[9]}}
    ],
    randomInput() {
        return {nums: Array.from({length: 7}, () => roll(12) - 3)};
    },
    code: `class Solution {
public:
    int findLengthOfLCIS(vector<int>& nums) {
        int ret = 0;
        int len = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < nums.size(); ++i)
        {
            if (nums[i - 1] < nums[i])
            {
                ++ len;
            }
            else
            {
                ret = max(ret, len);
                len = 1;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(ret, len);
    }
};`.split("\n"),
    trace({nums}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        if (!Array.isArray(nums) || !nums.every(Number.isInteger)) throw Error("Supply an integer sequence.");
        let ret = 0, len = 1;
        function frame(phase, note, i) {
            const start = Math.max(0, Math.min(i - 3, nums.length - 5));
            show(phase, note, {nums:nums.slice(start, start + 5), start, i, ret, len});
        }
        frame("SEED", "Initialize run length to one.", 0);
        for (let i = 1; i < nums.length; ++i) {
            if (nums[i - 1] < nums[i]) {
                ++len;
                frame("EXTEND", "Strict rise at index " + i, i);
            } else {
                ret = Math.max(ret, len);
                len = 1;
                frame("RESET", "Save the best and restart at " + i, i);
            }
        }
        const result = Math.max(ret, len);
        frame("COMPLETE", "Longest run length = " + result, nums.length - 1);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
