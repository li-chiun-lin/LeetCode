import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "769. Max Chunks To Make Sorted";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ arr }) {
    const show = playback(), cuts = [];
    let expect = 0, current = 0;
    const bits = mask => mask.toString(2).padStart(arr.length, "0");
    const rows = () => [
        ["Values", arr, arr.map((_, k) => cuts.includes(k) ? "emerald" : expect & (1 << k) ? "brass" : "neutral")],
        ["Expected", [bits(expect)], ["brass"]],
        ["Seen", [bits(current)], ["teal"]],
        ["Cut after", [...cuts], cuts.map(() => "emerald")]
    ];
    show("START", "Bit zero is on the right.", rows);
    for (let i = 0; i < arr.length; i++) {
        expect |= 1 << i;
        current |= 1 << arr[i];
        show("SET BITS", "Index " + i + " sets the upper bit, value " + arr[i] + " the lower.", rows);
        if (expect === current) {
            cuts.push(i);
            expect = current = 0;
            show("CUT", "Matching masks close a chunk. Clear both.", rows);
        }
    }
    return show("COMPLETE", "Maximum chunks · " + cuts.length, rows, cuts.length);
}

export default {
    id: 769, title, stageOnly: true,
    subtitle: "Compare index and value masks, then clear both at each cut.",
    fields: [
        { key: "arr", type: "array", label: "Permutation from 0", placeholder: "1,0,2,3,4" }
    ],
    presets: [
        { name: "Early cut", input: {"arr":[1,0,2,3,4]} },
        { name: "One chunk", input: {"arr":[4,3,2,1,0]} },
        { name: "Two swaps", input: {"arr":[1,0,3,2]} }
    ],
    randomInput() {
        const arr = Array.from({ length: 7 }, (_, i) => i);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return { arr };
    },
    code: `class Solution {
public:
    int maxChunksToSorted(vector<int>& arr) {
        int n = arr.size();
        int cnt = 0;
        int expect = 0;
        int current = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            expect |= 1 << i;
            current |= 1 << arr[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (expect == current)
            {
                ++ cnt;
                expect = 0;
                current = 0;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
