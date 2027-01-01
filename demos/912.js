import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "912. Sort an Array";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function trace({ nums }) {
    const a = [...nums], show = playback();
    function sort(l, r) {
        if (l + 1 >= r) return;
        const mid = Math.floor((l + r) / 2), tmp = [];
        let i = l, j = mid;
        function build() {
            const start = Math.max(0, Math.min(l, a.length - 10));
            const values = a.slice(start, start + 10);
            return { rows: [
                ["Range", ["[" + l + ", " + mid + ")", "[" + mid + ", " + r + ")"], ["brass", "teal"], 110],
                ["Array", values, values.map((_, k) => {
                    const p = start + k;
                    return p < l || p >= r ? "neutral" : p < mid ? "brass" : "teal";
                }), 56],
                ["Heads", [i < mid ? a[i] : "–", j < r ? a[j] : "–"], ["brass", "teal"], 80],
                ["Buffer", tmp.slice(-10), [], 56]
            ] };
        }
        show("SPLIT", "Divide at index " + mid + " and sort the left half first.", build);
        sort(l, mid);
        sort(mid, r);
        function take(left) {
            tmp.push(left ? a[i++] : a[j++]);
            show("MERGE", "Take " + tmp.at(-1) + " from the " + (left ? "left" : "right") + " half.", build);
        }
        while (i < mid && j < r) take(a[i] <= a[j]);
        while (i < mid) take(true);
        while (j < r) take(false);
        for (let p = l; p < r; p++) a[p] = tmp[p - l];
        show("COPY BACK", "Write the buffer into [" + l + ", " + r + ").", build);
    }
    sort(0, a.length);
    return show("COMPLETE", a.length + " values in ascending order.", () => ({
        rows: [["Original", nums.slice(0, 12), [], 56], ["Sorted", a.slice(0, 12), a.slice(0, 12).map(() => "emerald"), 56]]
    }), a);
}

export default {
    id: 912, title, stageOnly: true,
    subtitle: "Split half-open intervals and merge the sorted halves, taking the left value on ties.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"5,2,3,1"}
    ],
    presets: [
        {"name":"Two halves","input":{"nums":[5,2,3,1]}},
        {"name":"Equal keys","input":{"nums":[5,1,1,2,0,0]}},
        {"name":"Signed values","input":{"nums":[-2,4,-7,3,0]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(31) - 15) };
    },
    code: `class Solution {
    void ms(vector<int>& nums, int l, int r)
    {
        if (l + 1 >= r)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        int mid = l + (r - l) / 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        ms(nums, l, mid);
        ms(nums, mid, r);
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> tmp;
        int i = l;
        int j = mid;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < mid && j < r)
        {
            if (nums[i] <= nums[j])
                tmp.push_back(nums[i ++]);
            else
                tmp.push_back(nums[j ++]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < mid)
        {
            tmp.push_back(nums[i ++]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (j < r)
        {
            tmp.push_back(nums[j ++]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = l; i < r; ++i)
            nums[i] = tmp[i - l];
    }
\x20\x20\x20\x20
public:
    vector<int> sortArray(vector<int>& nums) {
        ms(nums, 0, nums.size());
\x20\x20\x20\x20\x20\x20\x20\x20
        return nums;
    }
};`.split("\n"),
    trace
};
