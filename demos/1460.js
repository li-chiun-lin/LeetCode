import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1460. Make Two Arrays Equal by Reversing Sub-arrays";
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

function trace({ target, arr }, count) {
    if (target.length !== arr.length) throw Error("Enter arrays of equal length.");
    const show = playback(count ? "Frequency map" : "In-place swaps");
    arr = [...arr];
    const hit = new Map();
    let i = 0, j = 0, current;
    function build() {
        const colors = (a, index) => a.map((_, p) => p === index ? "brass" : p < index && (count || p < i) ? "teal" : "neutral");
        const rows = [["Target", target, colors(target, i)], ["Array", arr, colors(arr, j)]];
        if (count) {
            const keys = [...hit.keys()].sort((a, b) => a - b);
            rows.push(["Value", keys, keys.map(k => k === current ? "brass" : "neutral")],
                ["Balance", keys.map(k => hit.get(k)), keys.map(k => hit.get(k) < 0 ? "crimson" : hit.get(k) ? "indigo" : "emerald")]);
        } else rows.push(["Indices", ["i = " + i, "j = " + j], "indigo"]);
        return rows;
    }
    if (count) {
        j = -1;
        for (; i < target.length; i++) {
            current = target[i];
            hit.set(current, (hit.get(current) || 0) + 1);
            show("COUNT", "Add one copy of " + current, build);
        }
        for (j = 0; j < arr.length; j++) {
            current = arr[j];
            hit.set(current, (hit.get(current) || 0) - 1);
            if (hit.get(current) < 0) return show("EXCESS", "No copies of " + current + " remain.", build, false);
            show("CONSUME", "Use one copy of " + current, build);
        }
    } else {
        while (i < target.length && j < arr.length) {
            if (target[i] === arr[j]) {
                show("MATCH", "Fix position " + i, build);
                i++;
                j++;
            } else {
                while (j < arr.length && target[i] !== arr[j]) {
                    show("SEARCH", "Look further right for " + target[i], build);
                    j++;
                }
                if (j === arr.length) return show("MISSING", "Could not find " + target[i], build, false);
                [arr[i], arr[j]] = [arr[j], arr[i]];
                show("SWAP", "Exchange positions " + i + " and " + j, build);
                j = i;
            }
        }
    }
    return show("COMPLETE", count ? "All counts balance." : "All positions match.", build, true);
}

export default {
    id: 1460, title, stageOnly: true,
    subtitle: "Match each target position by swapping, or consume one count per array element.",
    fields: [
        {"key":"target","type":"array","label":"Target","placeholder":"1,2,3,4"},
        {"key":"arr","type":"array","label":"Starting array","placeholder":"2,4,1,3"}
    ],
    presets: [
        {"name":"Reorder","input":{"target":[1,2,3,4],"arr":[2,4,1,3]}},
        {"name":"Missing copy","input":{"target":[1,2,2],"arr":[1,1,2]}},
        {"name":"Equal","input":{"target":[7],"arr":[7]}}
    ],
    randomInput() {
        const target = Array.from({ length: 6 }, () => 1 + roll(5));
        const arr = [...target].reverse();
        if (roll(2)) arr[2] = 6;
        return { target, arr };
    },
    approaches: [
        { name: "In-place swap simulation", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    bool canBeEqual(vector<int>& target, vector<int>& arr) {
        int i = 0;
        int j = 0;

        while (i < target.size() && j < arr.size())
        {
            if (target[i] == arr[j])
            {
                ++ i;
                ++ j;
            }
            else
            {
                while (j < arr.size() && target[i] != arr[j])
                    ++ j;

                if (j == arr.size())
                    return false;

                swap(arr[i], arr[j]);

                j = i;
            }
        }

        return true;
    }
};`.split("\n") },
        { name: "Frequency map count check", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    bool canBeEqual(vector<int>& target, vector<int>& arr) {
        map<int, int> hit;

        for (int x : target)
            ++ hit[x];

        for (int x : arr)
            if (-- hit[x] < 0)
                return false;

        return true;
    }
};`.split("\n") }
    ]
};
