import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "771. Jewels and Stones";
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

function trace({ jewels, stones }) {
    const show = playback(), set = new Set(jewels);
    let count = 0, i = -1;
    function rows() {
        const start = Math.max(0, Math.min(i - 4, stones.length - 8));
        const visible = [...stones.slice(start, start + 8)];
        return [
            ["Jewel set", [[...set].sort().join("")], ["indigo"]],
            ["Stones", visible, visible.map((c, k) => k + start === i ? "brass" :
                k + start < i && set.has(c) ? "teal" : "neutral")],
            ["Matches", [count], ["emerald"]]
        ];
    }
    show("BUILD SET", "Uppercase and lowercase letters are distinct.", rows);
    for (i = 0; i < stones.length; i++) {
        const match = set.has(stones[i]);
        if (match) count++;
        show(match ? "COUNT" : "SKIP", "Stone " + (i + 1) + " · " + stones[i] + (match ? " is a jewel." : " is absent from the set."), rows);
    }
    return show("COMPLETE", count + " of " + stones.length + " stones are jewels.", rows, count);
}

export default {
    id: 771, title, stageOnly: true,
    subtitle: "Test each stone against the case-sensitive jewel set.",
    fields: [
        { key: "jewels", type: "text", label: "Jewel types", placeholder: "aA" },
        { key: "stones", type: "text", label: "Stones", placeholder: "aAAbbbb" }
    ],
    presets: [
        { name: "Mixed case", input: {"jewels":"aA","stones":"aAAbbbb"} },
        { name: "No match", input: {"jewels":"z","stones":"ZZ"} },
        { name: "All jewels", input: {"jewels":"RB","stones":"BRBR"} }
    ],
    randomInput() {
        return { jewels: ["aB", "Ab", "AB"][roll(3)], stones: Array.from({ length: 8 }, () => "aAbB"[roll(4)]).join("") };
    },
    code: `class Solution {
public:
    int numJewelsInStones(string jewels, string stones) {
        set<char> ss(begin(jewels), end(jewels));
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : stones)
            if (ss.count(c))
                ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
