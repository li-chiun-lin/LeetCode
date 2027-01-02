import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1636. Sort Array by Increasing Frequency";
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

function trace({ nums }) {
    const show = playback("Frequency pairs");
    const freq = new Map(), pairs = [], output = [...nums];
    let i;
    function build() {
        const colors = nums.map((_, k) => k === i ? "brass" : "neutral");
        return [["Input", nums, colors], ["Counts", nums.map(x => freq.get(x) ?? 0), colors],
            ["Count, x", pairs.map(p => p.join(", ")), "teal"],
            ["Output", output, output.map((_, k) => pairs.length === nums.length && k <= i ? "emerald" : "neutral")]];
    }
    for (i = 0; i < nums.length; i++) {
        const x = nums[i];
        freq.set(x, (freq.get(x) ?? 0) + 1);
        show("COUNT", "Count of " + x + " reaches " + freq.get(x) + ".", build);
    }
    for (i = 0; i < nums.length; i++) pairs.push([freq.get(nums[i]), nums[i]]);
    i = -1;
    show("PAIR", "Attach each value’s total count.", build);
    pairs.sort(([a, x], [b, y]) => a - b || y - x);
    show("SORT", "Lower counts first. Larger values win ties.", build);
    for (i = 0; i < pairs.length; i++) {
        output[i] = pairs[i][1];
        show("WRITE", "Copy " + output[i] + " into position " + i + ".", build);
    }
    return show("COMPLETE", "Values are ordered by frequency.", build, output);
}

export default {
    id: 1636, title, stageOnly: true,
    subtitle: "Attach a count to every copy. Sort by increasing count and break ties by decreasing value.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"1,1,2,2,2,3"}
    ],
    presets: [
        {"name":"Count groups","input":{"nums":[1,1,2,2,2,3]}},
        {"name":"Tied counts","input":{"nums":[2,3,1,3,2]}},
        {"name":"Signed values","input":{"nums":[-1,0,0,-1,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(5) - 2) };
    },
    code: `bool cmp(pair<int, int> &a, pair<int, int> &b)
{
    if (a.first == b.first)
        return a.second > b.second;

    return a.first < b.first;
}

class Solution {
public:
    vector<int> frequencySort(vector<int>& nums) {
        map<int, int> freq;

        for (int n : nums)
            ++ freq[n];

        vector<pair<int, int>> ext(nums.size());

        for (int i = 0; i < nums.size(); ++i)
            ext[i] = make_pair(freq[nums[i]], nums[i]);

        sort(ext.begin(), ext.end(), cmp);

        for (int i = 0; i < nums.size(); ++i)
            nums[i] = ext[i].second;

        return nums;
    }
};`.split("\n"),
    trace
};
