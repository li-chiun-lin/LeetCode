import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1186. Maximum Subarray Sum with One Deletion";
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


function trace({ arr }) {
    const show = playback();
    if (arr.length === 1) return show("COMPLETE", "Keep the only element.", () => [["Best", arr, ["emerald"]]], arr[0]);
    let one = Math.max(arr[0], arr[1]), zero = Math.max(arr[0], 0) + arr[1];
    let best = Math.max(zero, one), i = 1;
    const build = () => {
        const start = Math.max(0, i-7), values = arr.slice(start, start+10);
        return [
            ["Array", values, values.map((_,j) => j+start === i ? "brass" : j+start < i ? "teal" : "neutral")],
            ["Delete 0", [zero], ["teal"]], ["Delete 1", [one], ["indigo"]], ["Best", [best], ["emerald"]]
        ];
    };
    show("SEED", "Use the first pair to initialize both states.", build);
    while (i + 1 < arr.length) {
        i++;
        const x = arr[i], skip = zero, extend = one + x;
        one = Math.max(skip, extend);
        zero = Math.max(zero + x, x);
        best = Math.max(best, zero, one);
        show("UPDATE", "Delete now (" + skip + ") or extend an earlier deletion (" + extend + ").", build);
    }
    return show("COMPLETE", "Maximum nonempty sum · " + best, build, best);
}

export default {
    id: 1186, title, stageOnly: true,
    subtitle: "Track the best ending sum with zero deletions and with exactly one.",
    fields: [
        { key: "arr", type: "array", label: "Values", placeholder: "1,-2,0,3" }
    ],
    presets: [
        { name: "Skip a dip", input: { arr: [1,-2,0,3] } },
        { name: "Negative", input: { arr: [-4,-1,-3] } },
        { name: "Single", input: { arr: [5] } },
        { name: "Keep all", input: { arr: [2,3,1] } }
    ],
    randomInput() {
        return { arr: Array.from({ length: 8 }, () => roll(17) - 8) };
    },
    code: `class Solution {
public:
    int maximumSum(vector<int>& arr) {
        int n = arr.size();

        // corner case
        if (n == 1)
            return arr[0];

        // when there are two elements,
        // if we already delete one element,
        int delete1 = max(arr[0], arr[1]);
        // if we do not delete any element yet,
        // then it could be arr[0] + arr[1], or
        // it could also be arr[1].
        int delete0 = max(arr[0], 0) + arr[1];

        int ret = max(delete0, delete1);

        // when there are more elements,
        for (int i = 2; i < n; ++i)
        {
            // how do we acquire the \`delete one element' case?
            // we can get it from previously \`delete zero element' and do not add the current arr[i], or
            // we can get it from previously \`delete one element' and then add the current arr[i],
            // in either case, we maintain \`delete one element', be it the current arr[i] or some other element before.
            delete1 = max(delete0, delete1 + arr[i]);
            // And how do we acquire the \`delete zero element' case?
            // we get it from previously \`delete zero element' and then add the current element, or
            // we can start A new subarray from here, the arr[i].
            delete0 = max(delete0 + arr[i], arr[i]);

            ret = max(ret, max(delete0, delete1));
        }

        return ret;
    }
};`.split("\n"),
    trace
};
