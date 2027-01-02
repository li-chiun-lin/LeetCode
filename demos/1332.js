import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1332. Remove Palindromic Subsequences";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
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

function trace({ s }) {
    if (!/^[ab]+$/.test(s)) throw Error("Enter a nonempty string of a and b.");
    const show = playback();
    let l = 0, r = s.length - 1;
    function build() {
        const gap = r - l > 7;
        const indices = gap ? [l, l+1, l+2, null, r-2, r-1, r]
            : Array.from({ length: Math.max(0, r - l + 1) }, (_, i) => l + i);
        const colors = indices.map(i => i === l || i === r ? (s[l] === s[r] ? "teal" : "crimson") : "neutral");
        return { caption: "Mirror check", rows: [
            ["Index", indices.map(i => i ?? "…"), "indigo"],
            ["Letters", indices.map(i => s[i] ?? "…"), colors],
            ["Matched", [l + " pairs"], "teal"]
        ] };
    }
    while (l < r) {
        if (s[l] !== s[r])
            return show("MISMATCH", "Remove all a’s, then all b’s · 2 steps.", build, 2);
        show("MATCH", "Both ends are " + s[l] + ". Move inward.", build);
        l++;
        r--;
    }
    return show("PALINDROME", "Remove the whole string in 1 step.", build, 1);
}

export default {
    id: 1332, title, stageOnly: true,
    subtitle: "Compare mirrored letters. A mismatch requires separate removals for a and b.",
    fields: [
        { key: "s", type: "text", label: "Letters a and b" }
    ],
    presets: [
        { name: "Palindrome", input: { s: "abbba" } },
        { name: "Inner mismatch", input: { s: "aaba" } },
        { name: "Single letter", input: { s: "b" } }
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => roll(2) ? 'a' : 'b').join('') };
    },
    trace,
    code: `class Solution {
public:
    int removePalindromeSub(string s) {
        int l = 0;
        int r = s.size() - 1;

        while (l < r)
        {
            if (s[l] != s[r])
                return 2;

            ++l;
            --r;
        }

        return 1;
    }
};`.split("\n")
};
