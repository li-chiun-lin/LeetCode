import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1574. Shortest Subarray to be Removed to Make Array Sorted";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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
    const show = playback();
    const n = arr.length;
    if (!n) throw Error("Enter at least one value.");
    let r = n - 1, l = -1, best, first = 0;
    const rows = () => [
        ["Index", arr.map((_, i) => i), arr.map((_, i) => i === l || i === r ? "brass" : "neutral")],
        ["Values", arr, arr.map((_, i) => i <= l ? "teal" : i >= r ? "emerald" : "neutral")],
        ["Bounds", ["l = " + l, "r = " + r]],
        ["Remove", arr.slice(first, first + (best ?? 0))], ["Best", [best ?? "–"], ["emerald"]]
    ];
    while (r > 0 && arr[r - 1] <= arr[r]) {
        --r;
        show("SUFFIX", "Sorted suffix begins at " + r + ".", rows);
    }
    best = r;
    show("BASELINE", "Remove the first " + r + " values.", rows);
    for (l = 0; l < n - 1 && l < r; ++l) {
        if (r === n || arr[l] <= arr[r]) {
            const length = r - l - 1;
            if (length < best) {
                best = length;
                first = l + 1;
            }
            show("JOIN", "This gap removes " + length + " values.", rows);
        } else {
            ++r;
            show("ADVANCE", "Prefix ends too high. Move r to " + r + ".", rows);
        }
        if (arr[l] > arr[l + 1]) break;
    }
    l = first - 1;
    r = first + best;
    return show("COMPLETE", "Shortest removal = " + best, rows, best);
}

export default {
    id: 1574, title, stageOnly: true,
    subtitle: "Find the sorted suffix, then test where the sorted prefix can join it.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,2,3,10,4,2,3,5"}
    ],
    presets: [
        {"name":"Middle gap","input":{"arr":[1,2,3,10,4,2,3,5]}},
        {"name":"Descending","input":{"arr":[5,4,3,2,1]}},
        {"name":"Already sorted","input":{"arr":[1,1,3]}},
        {"name":"One value","input":{"arr":[2]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    int findLengthOfShortestSubarray(vector<int>& arr) {
        int n = size(arr);
        int r = n - 1;

        while (r > 0 && arr[r - 1] <= arr[r])
            -- r;

        // we can remove [0, r - 1]
        int ans = r;

        for (int l = 0; l < n - 1 && l < r; ++l)
        {
            // we can remove [l + 1, r - 1]
            if (r == n || arr[l] <= arr[r])
                ans = min(ans, r - l - 1);
            else
                ++ r;

            if (arr[l] > arr[l + 1])
                break;
        }

        return ans;
    }
};`.split("\n"),
    trace
};
