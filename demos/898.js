import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "898. Bitwise ORs of Subarrays";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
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

function trace({ arr }) {
    if (!Array.isArray(arr) || !arr.length || !arr.every(x => Number.isInteger(x) && x >= 0))
        throw Error("Enter nonnegative integers.");
    const sets = [new Set(), new Set()], ans = new Set(), show = playback();
    let pre = 1, cur = 0;
    const summary = () => [["Distinct", [ans.size], ["emerald"]], ["Sample", [...ans].slice(0, 10)]];
    for (const x of arr) {
        sets[cur] = new Set([x]);
        const build = () => ({ rows: [
            ["New", [x, x.toString(2)], ["brass", "indigo"]],
            ["Set " + pre, [...sets[pre]]],
            ["Set " + cur, [...sets[cur]], [...sets[cur]].map(() => "teal")],
            ...summary()
        ] });
        show("SEED", "Start a one-element subarray.", build);
        for (const y of sets[pre]) {
            sets[cur].add(x | y);
            show("EXTEND", x + " | " + y + " = " + (x | y), build);
        }
        for (const value of sets[cur]) ans.add(value);
        show("UNION", "Merge the new suffix results before swapping.", build);
        [cur, pre] = [pre, cur];
    }
    return show("COMPLETE", ans.size + " distinct subarray ORs", () => ({ rows: summary() }), ans.size);
}

export default {
    id: 898, title, stageOnly: true,
    subtitle: "Alternate two sets of suffix ORs and merge each into the global set.",
    fields: [
        { key: "arr", type: "array", label: "Nonnegative integers", placeholder: "1,2,4" }
    ],
    presets: [
        { name: "Separate bits", input: {"arr":[1,2,4]} },
        { name: "Repeated bits", input: {"arr":[1,1,2]} },
        { name: "Zero", input: {"arr":[0]} },
        { name: "Overlap", input: {"arr":[3,5,6,0]} }
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => roll(16)) };
    },
    code: `class Solution {
public:
    int subarrayBitwiseORs(vector<int>& arr) {
        vector<unordered_set<int>> ss(2);
        unordered_set<int> ans;
        int pre = 1;
        int cur = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : arr)
        {
            ss[cur] = {x};
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int y : ss[pre])
                ss[cur].insert(x | y);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ans.insert(begin(ss[cur]), end(ss[cur]));
            swap(cur, pre);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans.size();
    }
};`.split("\n"),
    trace
};
