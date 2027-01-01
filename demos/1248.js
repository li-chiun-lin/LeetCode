import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1248. Count Number of Nice Subarrays";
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
                const left = width === 420 ? 112 : 168;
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

function scan(nums,k) {
    if (!Number.isInteger(k) || k < 1 || k > nums.length || !nums.every(v => Number.isInteger(v) && v > 0))
        throw Error("Use positive integers and k between 1 and the array length.");
    const show = playback();
    return (i, phase, note, build, result) => show(phase, note, () => {
        const from = Math.max(0, i-9), cells = nums.slice(from,i+1);
        return [
            ["i = " + i, cells, cells.map((v,j) => from+j === i ? "brass" : v%2 ? "indigo" : "neutral")],
            ...build()
        ];
    }, result);
}

function dequeTrace({ nums, k }) {
    const show = scan(nums,k), dq = [-1];
    let head = 0, ret = 0;
    const build = () => [
        [dq.length-head > 8 ? "First 8" : "Deque", dq.slice(head,head+8), ["indigo","teal"]],
        ["Count", ["k " + k, "Total " + ret], ["brass","emerald"]]
    ];
    for (let i = 0; i < nums.length; ++i) {
        if (nums[i] % 2) dq.push(i);
        if (dq.length-head > k+1) ++head;
        const ready = dq.length-head === k+1;
        const add = ready ? (dq.length-head > 1 ? dq[head+1] : i) - dq[head] : 0;
        ret += add;
        show(i, "DEQUE", ready ? "Starts · " + dq[head+1] + " − (" + dq[head] + ") = " + add : "Waiting for k odd indices.", build);
    }
    return show(nums.length-1, "COMPLETE", "Nice subarrays · " + ret, build, ret);
}

function windowTrace({ nums, k }) {
    const show = scan(nums,k);
    let cnt = 0, j = 0, o = 0, c = 0;
    const build = () => [
        ["Window", ["j " + j, "o " + o, "k " + k], ["teal","indigo","brass"]],
        ["Count", ["c " + c, "Total " + cnt], ["teal","emerald"]]
    ];
    for (let i = 0; i < nums.length; ++i) {
        if (nums[i] % 2) {
            ++o;
            c = 0;
        }
        while (o === k) {
            ++c;
            // The second C++ block uses += here, even for a departing odd value.
            o += nums[j++] % 2;
            show(i, "ADVANCE", "Add the outgoing parity to o and advance j.", build);
        }
        cnt += c;
        show(i, "ACCUMULATE", "Add " + c + " to the running count.", build);
    }
    return show(nums.length-1, "COMPLETE", "Source return value · " + cnt, build, cnt);
}

export default {
    id: 1248, title, stageOnly: true,
    subtitle: "Compare the two source routines for counting subarrays with k odd values.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"1,1,2,1,1"},
        {"key":"k","type":"number","label":"Odd count k","placeholder":"3"}
    ],
    presets: [
        {"name":"Three odds","input":{"nums":[1,1,2,1,1],"k":3}},
        {"name":"All even","input":{"nums":[2,4,6],"k":1}},
        {"name":"Even margins","input":{"nums":[2,2,1,2,1,2,2],"k":2}},
        {"name":"Repeated windows","input":{"nums":[1,3,5],"k":1}}
    ],
    randomInput() {
        return { nums: Array.from({length: 9}, () => 1 + roll(12)), k: 1 + roll(4) };
    },
    approaches: [
        {
            name: "Odd index deque", stageOnly: true,
            subtitle: "Count starts between the first two deque entries.",
            code: `class Solution {
public:
    int numberOfSubarrays(vector<int>& nums, int k) {
        int n = nums.size();
        deque<int> dq = {-1};
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (nums[i] % 2)
                dq.push_back(i);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (dq.size() > k + 1)
                dq.pop_front();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (dq.size() == k + 1)
                ret += (dq.size() > 1 ? dq[1] : i) - dq.front();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
            trace: dequeTrace
        },
        {
            name: "Sliding window", stageOnly: true,
            subtitle: "Follow the source update that adds the departing parity to o.",
            code: `class Solution {
public:
    int numberOfSubarrays(vector<int>& nums, int k) {
        int n = nums.size();
        int cnt = 0;
        int j = 0;
        int o = 0;
        int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (nums[i] % 2)
            {
                ++ o;
                c = 0;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (o == k)
            {
                ++ c;
                o += nums[j ++] % 2;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            cnt += c;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
            trace: windowTrace
        }
    ]
};
