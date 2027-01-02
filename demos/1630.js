import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1630. Arithmetic Subarrays";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ nums, l, r }) {
    if (l.length !== r.length || l.some((v, i) => v < 0 || v >= r[i] || r[i] >= nums.length))
        throw Error("Use paired inclusive ranges of at least two elements.");
    const show = playback("Adjacent gaps"), ans = [];
    let i, j, sub = [], gaps = [];
    function build() {
        return [["Input", nums, nums.map((_, k) => l[i] <= k && k <= r[i] ? "teal" : "neutral")],
            ["Sorted", sub, sub.map((_, k) => k === j || k === j - 1 ? "brass" : "neutral")],
            ["Gaps", gaps, gaps.map(g => g === gaps[0] ? "teal" : "crimson")],
            ["Answers", ans, ans.map(ok => ok ? "emerald" : "crimson")]];
    }
    for (i = 0; i < l.length; i++) {
        sub = nums.slice(l[i], r[i] + 1).sort((a, b) => a - b);
        const diff = sub[1] - sub[0];
        gaps = [];
        j = 1;
        show("SORT", "Range [" + l[i] + ", " + r[i] + "] needs gap " + diff + ".", build);
        let same = true;
        for (; j < sub.length && same; j++) {
            const gap = sub[j] - sub[j - 1];
            gaps.push(gap);
            same = gap === diff;
            show(same ? "MATCH" : "STOP", gap + (same ? " = " : " ≠ ") + diff, build);
        }
        ans.push(same);
        j = -1;
        show("RECORD", same ? "All gaps match." : "A different gap rules out this range.", build);
    }
    return show("COMPLETE", "Arithmetic ranges = " + ans.filter(Boolean).length, build, ans);
}

export default {
    id: 1630, title, stageOnly: true,
    subtitle: "Sort each inclusive slice and compare adjacent gaps until one differs.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"4,6,5,9,3,7"},
        {"key":"l","type":"array","label":"Left indices","placeholder":"0,0,2"},
        {"key":"r","type":"array","label":"Right indices","placeholder":"2,3,5"}
    ],
    presets: [
        {"name":"Mixed ranges","input":{"nums":[4,6,5,9,3,7],"l":[0,0,2],"r":[2,3,5]}},
        {"name":"Zero gap","input":{"nums":[2,2,2,3],"l":[0,1],"r":[2,3]}},
        {"name":"Negative values","input":{"nums":[-1,-5,-3],"l":[0,1],"r":[2,2]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => roll(9) - 4), l: [0, 1, 3], r: [2, 5, 4] };
    },
    code: `class Solution {
public:
    vector<bool> checkArithmeticSubarrays(vector<int>& nums, vector<int>& l, vector<int>& r) {
        int n = nums.size();
        int m = l.size();
        vector<bool> ret(m);

        for (int i = 0; i < m; ++i)
        {
            vector<int> sub(begin(nums) + l[i], begin(nums) + r[i] + 1);
            sort(begin(sub), end(sub));

            int dif = sub[1] - sub[0];
            bool same = true;

            for (int j = 1; j < sub.size() && same; ++j)
                same = (sub[j] - sub[j - 1]) == dif;

            ret[i] = same;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
