import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1561. Maximum Number of Coins You Can Get";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Greedy pairs") {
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

function trace({ piles }) {
    if (!piles.length || piles.length % 3) throw Error("Enter a multiple of three piles.");
    const show = playback(), n = piles.length / 3;
    const sorted = [...piles].sort((a, b) => a - b);
    const mine = [], alice = [];
    let total = 0;
    const build = () => [
        ["Sorted", sorted, sorted.map((_, j) => j < n ? "indigo" : j >= n + 2 * mine.length ?
            "neutral" : (j - n) % 2 ? "brass" : "emerald")],
        ["Bob", sorted.slice(0, n), "indigo"],
        ["Alice", alice, "brass"], ["You", mine, "emerald"], ["Total", [total], "teal"]
    ];
    show("SORT", "Set aside " + n + " small piles for Bob.", build);
    for (let i = n; i < sorted.length; i += 2) {
        mine.push(sorted[i]);
        alice.push(sorted[i + 1]);
        total += sorted[i];
        show("PAIR", "You take " + sorted[i] + " and Alice takes " + sorted[i + 1] + ".", build);
    }
    return show("TOTAL", "Maximum coins = " + total, build, total);
}

export default {
    id: 1561, title, stageOnly: true,
    subtitle: "Reserve the smallest third for Bob. Take the smaller pile from each remaining pair.",
    fields: [
        {"key":"piles","type":"array","label":"Pile sizes","placeholder":"9,8,7,6,5,1,2,3,4"}
    ],
    presets: [
        {"name":"Three rounds","input":{"piles":[9,8,7,6,5,1,2,3,4]}},
        {"name":"Ties","input":{"piles":[2,4,1,2,7,8]}},
        {"name":"One round","input":{"piles":[2,4,5]}}
    ],
    randomInput() {
        return { piles: Array.from({ length: 6 }, () => 1 + roll(15)) };
    },
    code: `class Solution {
public:
    int maxCoins(vector<int>& piles) {
        int n3 = piles.size();
        int n = n3 / 3;
        sort(begin(piles), end(piles));
        int ret = 0;
        for (int i = n; i < n3; i += 2)
            ret += piles[i];
        return ret;
    }
};`.split("\n"),
    trace
};
