import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1031. Maximum Sum of Two Non-Overlapping Subarrays";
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

function plot(svg, width, { nums, acc, f, s, a, b, fst, snd }) {
    const start = Math.max(0, Math.min(f, s, nums.length - 9));
    const pitch = Math.min(76, (width - 56) / Math.min(nums.length, 9));
    nums.slice(start, start + 9).forEach((v, k) => {
        const i = start + k, x = width / 2 + (k - (Math.min(nums.length, 9) - 1) / 2) * pitch;
        const tone = i >= f && i < f + a ? "brass" : i >= s && i < s + b ? "teal" : "neutral";
        pill(svg, x, 96, pitch - 4, i, "indigo");
        pill(svg, x, 144, pitch - 4, v, tone);
    });
    const sum = (i, len, table) => table ? "sum[" + i + "] = " + table[i]
        : acc[i + len] + " − " + acc[i] + " = " + (acc[i + len] - acc[i]);
    pill(svg, width / 2, 200, 290, "First  · " + sum(f, a, fst), "brass");
    pill(svg, width / 2, 244, 290, "Second · " + sum(s, b, snd), "teal");
}

function trace({ nums, firstLen: a, secondLen: b }, cache) {
    const n = nums.length, show = playback(), acc = [0];
    if (![a,b].every(x => Number.isInteger(x) && x > 0) || a + b > n) throw Error("Both windows must fit.");
    for (const v of nums) acc.push(acc.at(-1) + v);
    function sums(len) {
        return Array.from({ length: n - len + 1 }, (_, i) => acc[i + len] - acc[i]);
    }
    const fst = cache ? sums(a) : null, snd = cache ? sums(b) : null;
    let best = 0, winner = [0, a];
    const state = (f, s) => ({ nums, acc, f, s, a, b, fst, snd });
    for (const reverse of [false, true]) {
        const [l, r, left, right] = reverse ? [b,a,snd,fst] : [a,b,fst,snd];
        for (let i = 0; i + l <= n; i++) {
            const x = left ? left[i] : acc[i + l] - acc[i];
            for (let j = i + l; j + r <= n; j++) {
                const y = right ? right[j] : acc[j + r] - acc[j];
                const f = reverse ? j : i, s = reverse ? i : j;
                if (x + y > best) {
                    best = x + y;
                    winner = [f, s];
                }
                show(reverse ? "SECOND FIRST" : "FIRST THEN SECOND", x + " + " + y + " = " + (x + y),
                    "Best " + best, () => state(f, s));
            }
        }
    }
    return show("COMPLETE", "Maximum combined sum · " + best, "Best " + best, () => state(...winner), best);
}

export default {
    id: 1031, title, stageOnly: true,
    subtitle: "Compare both orders of the two windows using prefix sums.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"0,6,5,2,2,5,1,9,4"},
        {"key":"firstLen","type":"number","label":"First length","placeholder":"1"},
        {"key":"secondLen","type":"number","label":"Second length","placeholder":"2"}
    ],
    presets: [
        {"name":"Second leads","input":{"nums":[0,6,5,2,2,5,1,9,4],"firstLen":1,"secondLen":2}},
        {"name":"First leads","input":{"nums":[8,9,1,2,7],"firstLen":2,"secondLen":1}},
        {"name":"Exact fit","input":{"nums":[2,4,6,3],"firstLen":2,"secondLen":2}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(10)), firstLen: 1 + roll(3), secondLen: 1 + roll(3) };
    },
    approaches: [{
        name: "C++ · Prefix differences",
        subtitle: "Subtract prefix sums for each pair of disjoint windows.",
        code: `class Solution {
public:
    int maxSumTwoNoOverlap(vector<int>& nums, int firstLen, int secondLen) {
        int n = nums.size();
        vector<int> acc(n + 1);

        for (int i = 0; i < n; ++i)
            acc[i + 1] = acc[i] + nums[i];

        int ret = 0;

        // first then second
        for (int f = 0; f + firstLen <= n; ++ f)
        {
            int fst = acc[f + firstLen] - acc[f];

            for (int s = f + firstLen; s + secondLen <= n; ++s)
            {
                int snd = acc[s + secondLen] - acc[s];

                ret = max(ret, fst + snd);
            }
        }

        // second then first
        for (int s = 0; s + secondLen <= n; ++s)
        {
            int snd = acc[s + secondLen] - acc[s];

            for (int f = s + secondLen; f + firstLen <= n; ++f)
            {
                int fst = acc[f + firstLen] - acc[f];

                ret = max(ret, fst + snd);
            }
        }

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · Cached sums",
        subtitle: "Precompute both window tables before scanning pairs.",
        code: `class Solution {
public:
    int maxSumTwoNoOverlap(vector<int>& nums, int firstLen, int secondLen) {
        int n = nums.size();
        vector<int> acc(n + 1);

        for (int i = 0; i < n; ++i)
            acc[i + 1] = acc[i] + nums[i];

        vector<int> fst(n + 1), snd(n + 1);

        for (int i = 0; i + firstLen <= n; ++i)
            fst[i] = acc[i + firstLen] - acc[i];

        for (int i = 0; i + secondLen <= n; ++i)
            snd[i] = acc[i + secondLen] - acc[i];

        int ret = 0;

        // first then second
        for (int f = 0; f + firstLen <= n; ++f)
            for (int s = f + firstLen; s + secondLen <= n; ++s)
                ret = max(ret, fst[f] + snd[s]);

        // second then first
        for (int s = 0; s + secondLen <= n; ++s)
            for (int f = s + secondLen; f + firstLen <= n; ++f)
                ret = max(ret, snd[s] + fst[f]);

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
