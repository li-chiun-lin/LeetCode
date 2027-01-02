import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1425. Constrained Subsequence Sum";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ nums, k }) {
    if (!nums.length || !Number.isInteger(k) || k < 1) throw Error("Enter numbers and a positive gap.");
    const show = playback(), sums = [...nums], dq = [];
    let best = nums[0], i = 0;
    function build() {
        const focus = nums.map((_, j) => j === i ? "brass" : j >= i - k && j < i ? "teal" : "neutral");
        return [
            ["Numbers", nums, focus],
            ["End sums", sums.map((s, j) => j <= i ? s : "·"), focus],
            ["Deque", dq, ["teal"]],
            ["Best", [best], ["emerald"]]
        ];
    }
    for (; i < nums.length; ++i) {
        const add = dq[0] ?? 0;
        sums[i] += add;
        best = Math.max(best, sums[i]);
        show("EXTEND", nums[i] + " + " + add + " = " + sums[i], build);
        while (dq.length && dq.at(-1) < sums[i]) dq.pop();
        if (sums[i] > 0) dq.push(sums[i]);
        const expire = i >= k && dq.length && dq[0] === sums[i - k];
        if (expire) dq.shift();
        show("UPDATE", expire ? "Remove the expired front." : "Keep positive sums in descending order.", build);
    }
    return show("COMPLETE", "Maximum non-empty sum = " + best, build, best);
}

export default {
    id: 1425, title, stageOnly: true,
    subtitle: "Extend each sum by the largest positive sum still within k positions.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"10,2,-10,5,20"},
        {"key":"k","type":"number","label":"Maximum gap","placeholder":"2"}
    ],
    presets: [
        {"name":"Bridge a loss","input":{"nums":[10,2,-10,5,20],"k":2}},
        {"name":"All negative","input":{"nums":[-1,-2,-3],"k":1}},
        {"name":"Equal sums","input":{"nums":[4,0,-5,3],"k":2}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 8 }, () => roll(21) - 10), k: 1 + roll(4) };
    },
    code: `class Solution {
public:
    int constrainedSubsetSum(vector<int>& nums, int k) {
        deque<int> dq;
        int ans = nums[0];

        for (int i = 0; i < nums.size(); ++i)
        {
            nums[i] += dq.size() ? dq.front() : 0;
            ans = max(ans, nums[i]);

            while (size(dq) && dq.back() < nums[i])
                dq.pop_back();

            if (nums[i] > 0)
                dq.push_back(nums[i]);

            if (i >= k && dq.size() && dq.front() == nums[i - k])
                dq.pop_front();
        }

        return ans;
    }
};`.split("\n"),
    trace
};
