import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "927. Three Equal Parts";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function strip(label, data, focus, color, limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ arr }) {
    const n = arr.length, show = playback(), idx = [];
    if (n < 3 || arr.some(v => v !== 0 && v !== 1)) throw Error("Enter at least three bits.");
    for (let i = 0; i < n; i++) if (arr[i]) idx.push(i);
    const len = idx.length / 3, len2 = 2 * len;
    let detail = ["Ones", [idx.length], ["brass"]];
    function build(cuts) {
        const colors = ["indigo", "teal", "brass"];
        const valid = cuts && cuts[0] >= 0;
        const parts = k => valid ? colors[k <= cuts[0] ? 0 : k < cuts[1] ? 1 : 2] : arr[k] ? "brass" : "neutral";
        return [
            strip("Bits", arr, valid ? cuts[0] : 0, parts),
            idx.length ? strip("1 at", idx, 0, k => Number.isInteger(len) ? colors[Math.floor(k / len)] : "brass", 6)
                : ["1 at", ["∅"]],
            detail, ["Cuts", [cuts ? "[" + cuts.join(", ") + "]" : "—"], [valid ? "emerald" : cuts ? "crimson" : "neutral"]]
        ];
    }
    const finish = (note, result = [-1, -1]) => show("COMPLETE", note, () => build(result), result);
    show("POSITIONS", "Record the index of every one.", build);
    if (!idx.length) return finish("All parts represent zero.", [0, n - 1]);
    if (idx.length % 3) return finish("The count of ones must be divisible by three.");
    for (let t = 1; t < len; t++) {
        const gaps = [t, len + t, len2 + t].map(k => idx[k] - idx[k - 1]);
        detail = ["Step " + t, gaps, ["indigo", "teal", "brass"]];
        show("DISTANCES", "Compare consecutive ones in each group.", build);
        if (gaps[0] !== gaps[1] || gaps[1] !== gaps[2]) return finish("The internal patterns differ.");
    }
    const tail = n - 1 - idx.at(-1);
    const gap1 = idx[len] - idx[len - 1] - 1, gap2 = idx[len2] - idx[len2 - 1] - 1;
    detail = ["Zeros", [gap1, gap2, "tail " + tail], ["indigo", "teal", "brass"]];
    show("TAIL", "Both gaps must fit the final run of zeros.", build);
    if (gap1 < tail || gap2 < tail) return finish("Too few zeros between groups.");
    return finish("End part one at i and start part three at j.", [idx[len - 1] + tail, idx[len2 - 1] + tail + 1]);
}

export default {
    id: 927, title, stageOnly: true,
    subtitle: "Compare distances between ones in three groups, then reserve the same trailing zeros.",
    fields: [
        {"key":"arr","type":"array","label":"Binary array","placeholder":"1,0,1,0,1,0"}
    ],
    presets: [
        {"name":"Three copies","input":{"arr":[1,0,1,0,1,0]}},
        {"name":"All zero","input":{"arr":[0,0,0,0]}},
        {"name":"Unequal gaps","input":{"arr":[1,1,1,0,1,1,1]}},
        {"name":"Short tail space","input":{"arr":[1,1,1,0]}}
    ],
    randomInput() {
        const bits = Array.from({ length: 3 }, () => roll(2));
        return { arr: roll(2) ? [...bits, ...bits, ...bits] : Array.from({ length: 9 }, () => roll(2)) };
    },
    code: `class Solution {
public:
    vector<int> threeEqualParts(vector<int>& arr) {
        int n = size(arr);
        vector<int> idx;

        for (int i = 0; i < n; ++i)
            if (arr[i])
                idx.push_back(i);

        // special case: all 0;s
        if (idx.empty())
            return {0, n - 1};

        if (size(idx) % 3)
            return {-1, -1};

        int len = size(idx) / 3;
        int len2 = len + len;

        // check patterns
        for (int t = 1; t < len; ++t)
        {
            int g1 = idx[t] - idx[t - 1];
            int g2 = idx[len + t] - idx[len + t - 1];
            int g3 = idx[len2 + t] - idx[len2 + t - 1];

            if (g1 != g2 || g2 != g3)
                return {-1, -1};
        }

        // check gap 0's
        int tail = n - 1 - idx.back();
        int gap1 = idx[len] - idx[len - 1] - 1;
        int gap2 = idx[len2] - idx[len2 - 1] - 1;

        if (gap1 < tail || gap2 < tail)
            return {-1, -1};

        return {idx[len - 1] + tail, idx[len2 - 1] + tail + 1};
    }
};`.split("\n"),
    trace
};
