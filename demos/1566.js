import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1566. Detect Pattern of Length M Repeated K or More Times";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Pattern search") {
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

function trace({ arr, m, k }) {
    if (![m, k].every(v => Number.isInteger(v) && v > 0)) throw Error("Use positive integers for m and k.");
    const show = playback();
    let i = 0, copies, a, b, valid;
    const build = () => [
        ["Values", arr, arr.map((_, t) => t === a || t === b ? valid ? "emerald" : "crimson" :
            t >= i && t < i + m ? "brass" : t >= i + m && t < i + copies * m ? "teal" : "neutral")],
        ["Pattern", arr.slice(i, i + m), "brass"],
        ["Copies", [copies + " / " + k]], ["Start", [i]]
    ];
    for (; i < arr.length; i++) {
        copies = 1;
        valid = true;
        while (copies < k && valid) {
            for (let j = 0; j < m && valid; j++) {
                a = i + j;
                b = a + m * copies;
                valid = b < arr.length && arr[a] === arr[b];
                if (valid && j === m - 1) copies++;
                show(valid ? "MATCH" : "REJECT", b >= arr.length ? "The next block runs past the end." :
                    "Compare slots " + a + " and " + b + ".", build);
            }
        }
        if (valid) return show("FOUND", k + " copies begin at index " + i + ".", build, true);
    }
    return show("ABSENT", "No start produces " + k + " copies.", () => [["Values", arr], ["Needed", [m + " x " + k]]], false);
}

export default {
    id: 1566, title, stageOnly: true,
    subtitle: "Try each starting index and compare successive blocks with the first block.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"4,1,2,1,2,1,2"},
        {"key":"m","type":"number","label":"Pattern length","placeholder":"2"},
        {"key":"k","type":"number","label":"Required copies","placeholder":"3"}
    ],
    presets: [
        {"name":"Three copies","input":{"arr":[4,1,2,1,2,1,2],"m":2,"k":3}},
        {"name":"Incomplete","input":{"arr":[1,2,1,2,1],"m":2,"k":3}},
        {"name":"Single value","input":{"arr":[1,4,4,4],"m":1,"k":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => 1 + roll(3)), m: 1 + roll(2), k: 2 + roll(2) };
    },
    code: `class Solution {
public:
    bool containsPattern(vector<int>& arr, int m, int k) {
        // for each index i, we assume it's the begin of a pattern of length m.
        for (int i = 0; i < arr.size(); ++i)
        {
            int kk = 1;
            bool valid = true;
            // we extend it untill k times,
            while (kk < k && valid)
            {
                // check if arr[i] ~ a[i + m] match with the newly extended kk-th pattern
                for (int j = 0; j < m && valid; ++j)
                    if (m * kk + i + j >= arr.size() || arr[i + j] != arr[m * kk + i + j])
                        valid = false;
                ++ kk;
            }
            if (valid)
                return true;
        }
        return false;
    }
};`.split("\n"),
    trace
};
