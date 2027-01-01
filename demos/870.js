import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "870. Advantage Shuffle";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 158;
                let y = 72;
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
                });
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

function trace({ nums1, nums2 }) {
    if (nums1.length !== nums2.length) throw Error("Use equal array lengths.");
    const show = playback(), available = [...nums1].sort((a, b) => a - b);
    const opponents = nums2.map((v, i) => [v, i]).sort(([a, i], [b, j]) => a - b || i - j);
    const result = Array(nums1.length).fill(null), lose = [];
    let focus = -1, wins = 0;
    function build() {
        const start = Math.max(0, focus - 6);
        const values = result.slice(start, start + 7);
        return { caption: "Wins · " + wins, rows: [
            ["Available", available.slice(-7)],
            ["Index", values.map((_, i) => start + i), values.map((_, i) => start+i === focus ? "brass" : "neutral")],
            ["Opponent", nums2.slice(start, start + 7)],
            ["Assigned", values.map(v => v ?? "·"), values.map((v, i) =>
                v == null ? "neutral" : v > nums2[start+i] ? "emerald" : "crimson")],
            ["Deferred", lose.slice(-7), lose.slice(-7).map(() => "brass")]
        ] };
    }
    show("SORT", "Compare the largest remaining values first.", build);
    while (opponents.length) {
        const [v, i] = opponents.pop(), high = available.at(-1);
        focus = i;
        if (high > v) {
            result[i] = available.pop();
            wins++;
            show("WIN", high + " beats " + v + " at index " + i, build);
        } else {
            lose.push(i);
            show("DEFER", high + " cannot beat " + v + ". Save index " + i, build);
        }
    }
    while (lose.length) {
        focus = lose.pop();
        result[focus] = available.pop();
        show("FILL", "Place " + result[focus] + " at deferred index " + focus, build);
    }
    focus = -1;
    return show("COMPLETE", "Maximum advantage · " + wins, build, result);
}

export default {
    id: 870, title, stageOnly: true,
    subtitle: "Beat the largest remaining opponent when possible. Fill deferred indices in reverse order.",
    fields: [
        { key: "nums1", type: "array", label: "Available values", placeholder: "2,7,11,15" },
        { key: "nums2", type: "array", label: "Opponents", placeholder: "1,10,4,11" }
    ],
    presets: [
        { name: "Four wins", input: { nums1: [2,7,11,15], nums2: [1,10,4,11] } },
        { name: "Defer a loss", input: { nums1: [12,24,8,32], nums2: [13,25,32,11] } },
        { name: "Repeated values", input: { nums1: [2,2,3,1], nums2: [2,2,2,4] } }
    ],
    randomInput() {
        const values = () => Array.from({ length: 6 }, () => roll(12));
        return { nums1: values(), nums2: values() };
    },
    code: `class Solution {
public:
    vector<int> advantageCount(vector<int>& nums1, vector<int>& nums2) {
        int n = nums1.size();
        vector<int> ret(n);
        vector<pair<int, int>> vec2(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            vec2[i] = {nums2[i], i};
\x20\x20\x20\x20
        // sort nums1 and nums2
        // and we also have to keep track the original index of elements in nums2.
        sort(begin(vec2), end(vec2));
        sort(begin(nums1), end(nums1));
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> lose;
\x20\x20\x20\x20\x20\x20\x20\x20
        // for each elements of nums2
        while (vec2.size())
        {
            // if we the largest of nums1 is still larger than the largetst element of nums2
            // good, if we put this largest element of nums1 to the index of that of the largetst element of nums2,
            // we can +1 to the advangtage.
            if (nums1.back() > vec2.back().first)
            {
                ret[vec2.back().second] = nums1.back();
                nums1.pop_back();
            }
            // and if the largest of nums1 can not \`win' the largest of nums2,
            // then there are no elements that can acquire this +1 advantage.
            // we give up this index and put it to \`lose'
            else
            {
                lose.push_back(vec2.back().second);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            vec2.pop_back();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // for all those \`lose' indices, we put the rest of the elements of nums1 in whatever order,
        // they will lose anyway...
        while (lose.size())
        {
            ret[lose.back()] = nums1.back();
            nums1.pop_back();
            lose.pop_back();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
