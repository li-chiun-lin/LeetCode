import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "893. Groups of Special-Equivalent Strings";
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

function trace({ words }) {
    const list = typeof words === "string" ? JSON.parse(words) : words;
    if (!Array.isArray(list) || !list.length || !list.every(w => typeof w === "string" && w.length === list[0].length && /^[a-z]+$/.test(w)))
        throw Error("Use a JSON array of equal-length lowercase words.");
    const show = playback(), groups = new Set();
    const n = list[0].length, h = Math.ceil(n / 2);
    const summary = () => [["Keys", [...groups].slice(-5)], ["Groups", [groups.size], ["emerald"]]];
    for (const word of list) {
        let w = [...word];
        const build = (l, r) => ({ rows: [
            ["Original", [word]],
            ["Slots", w, w.map((_, i) => i === l || i === r ? "brass" : i < h ? "teal" : "indigo")],
            ...summary()
        ] });
        for (let l = 1, r = n - 2 + n % 2; l < r; l += 2, r -= 2) {
            [w[l], w[r]] = [w[r], w[l]];
            show("PARTITION", "Swap slots " + l + " and " + r + " to separate parity.", () => build(l, r));
        }
        w = w.slice(0, h).sort().concat(w.slice(h).sort());
        show("SORT", "Sort even and odd letters separately.", build);
        const before = groups.size;
        groups.add(w.join(""));
        show("INSERT", groups.size === before ? "This key already exists." : "A new key starts a group.", build);
    }
    return show("COMPLETE", groups.size + " distinct keys", () => ({ rows: summary() }), groups.size);
}

export default {
    id: 893, title, stageOnly: true,
    subtitle: "Move even positions to the front and sort each half to identify equivalent words.",
    fields: [
        { key: "words", type: "text", label: "Words (JSON)", placeholder: "[\"abcd\",\"cdab\",\"adcb\",\"cbad\",\"xyzz\",\"zzxy\"]" }
    ],
    presets: [
        { name: "Parity swaps", input: {"words":"[\"abcd\",\"cdab\",\"adcb\",\"cbad\",\"xyzz\",\"zzxy\"]"} },
        { name: "Odd length", input: {"words":"[\"abc\",\"cba\",\"bac\",\"bca\"]"} },
        { name: "Single letters", input: {"words":"[\"a\",\"a\",\"b\"]"} }
    ],
    randomInput() {
        const words = Array.from({ length: 6 }, () => Array.from({ length: 4 }, () => "abc"[roll(3)]).join(""));
        return { words: JSON.stringify(words) };
    },
    code: `class Solution {
public:
    int numSpecialEquivGroups(vector<string>& words) {
        int m = words.size();
        int n = words[0].size();
        int h = (n + 1) / 2;
        set<string> ss;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& w : words)
        {
            // swap all those even-indexed char to the front of \`w'
            // and all those odd-indexed char to the back of \`w'
            int l = 1;
            int r = n - 2 + (n % 2);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (l < r)
            {
                swap(w[l], w[r]);
                l += 2;
                r -= 2;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // sort the left half and right half of \`w' separately.
            // so that if words[i] and word[j] are special-equivalent,\x20
            // they will become the same \`w' after sorting.
            sort(begin(w), begin(w) + h);
            sort(begin(w) + h, end(w));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // count the appearance of each special-equivalent class
            ss.insert(w);
        }

        return ss.size();
    }
};`.split("\n"),
    trace
};
