import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1346. Check If N and Its Double Exist";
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

function trace({ arr }) {
    if (arr.length < 2 || !arr.every(Number.isInteger)) throw Error("Enter at least two integers.");
    const show = playback();
    const zeros = arr.filter(v => v === 0).length;
    const initial = () => [
        ["Input", arr.slice(0, 12), arr.slice(0, 12).map(v => v === 0 ? "brass" : "neutral")],
        ["Zeros", [zeros], ["teal"]]
    ];
    show("COUNT", "Count zeros before removing duplicates.", initial);
    if (zeros > 1) return show("COMPLETE", "Two distinct zeros satisfy 0 = 2 × 0.", initial, true);

    const set = new Set(arr), sorted = [...set].sort((a, b) => a - b);
    let index = 0;
    function build() {
        const values = sorted.slice(Math.max(0, index - 4), index + 5);
        const v = sorted[index];
        return [
            ["Sorted", values, values.map(x => x === v ? "brass" : x === 2 * v ? "emerald" : "neutral")],
            ["Lookup", [v, v ? "× 2 → " + 2 * v : "Skip"], ["brass", "indigo"]]
        ];
    }
    for (const v of sorted) {
        if (v !== 0 && set.has(2 * v)) return show("COMPLETE", "Pair found · " + v + " × 2 = " + 2 * v, build, true);
        show("SEARCH", v ? "The set does not contain " + 2 * v + "." : "One zero cannot pair with itself.", build);
        index++;
    }
    return show("COMPLETE", "No double found · false", initial, false);
}

export default {
    id: 1346, title, stageOnly: true,
    subtitle: "Check for two zeros before searching the ordered set for doubles.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"10,2,5,3"}
    ],
    presets: [
        {"name":"Double","input":{"arr":[10,2,5,3]}},
        {"name":"Two zeros","input":{"arr":[0,4,0]}},
        {"name":"No pair","input":{"arr":[3,1,7,0]}},
        {"name":"Negative","input":{"arr":[-4,-2,3]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(21) - 10) };
    },
    code: `class Solution {
public:
    bool checkIfExist(vector<int>& arr) {
        // Special case: Check if there are at least two zeros in the array
        if (count(begin(arr), end(arr), 0) > 1) {
            return true;
        }

        // Store unique elements in a set
        set<int> elementsSet(begin(arr), end(arr));

        // Iterate through each number in the set
        for (int num : elementsSet) {
            // If num is not zero, check if its double exists in the set
            if (num != 0 && elementsSet.count(num * 2)) {
                return true;
            }
        }

        return false; // Return false if no such pair is found
    }
};`.split("\n"),
    trace
};
