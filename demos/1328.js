import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1328. Break a Palindrome";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ p }) {
    if (!/^[a-z]+$/.test(p) || p !== [...p].reverse().join("")) throw Error("Enter a lowercase palindrome.");
    const show = playback(), letters = [...p];
    let focus = 0;
    const build = () => {
        const start = Math.max(0, Math.min(focus - 3, p.length - 8));
        const indices = Array.from({ length: Math.min(8, p.length) }, (_, i) => start + i);
        const colors = indices.map(i => i === focus ? "brass" : i === p.length - focus - 1 ? "indigo" : "neutral");
        return { caption: "Index · " + focus, rows: [
            ["Before", indices.map(i => p[i]), colors],
            ["Mirror", indices.map(i => p[p.length - 1 - i]), colors],
            ["After", indices.map(i => letters[i] ?? "∅"), indices.map(i => letters[i] !== p[i] ? "emerald" : "neutral")]
        ] };
    };
    for (; focus < Math.floor(p.length / 2); focus++) {
        if (letters[focus] !== "a") {
            letters[focus] = "a";
            return show("REPLACE", "Lower the earliest possible letter to a.", build, letters.join(""));
        }
        show("SKIP", "This letter is already a.", build);
    }
    focus = p.length - 1;
    letters[focus] = "b";
    if (p.length < 2) {
        letters.pop();
        return show("IMPOSSIBLE", "One letter always reads the same backward.", build, "");
    }
    return show("REPLACE", "Raise the last letter to b to keep the prefix.", build, letters.join(""));
}

export default {
    id: 1328, title, stageOnly: true,
    subtitle: "Lower the first non-a in the left half, or raise the last letter to b.",
    fields: [
        {"key":"p","type":"text","label":"Lowercase palindrome","placeholder":"abccba"}
    ],
    presets: [
        {"name":"First change","input":{"p":"abccba"}},
        {"name":"Skip center","input":{"p":"aba"}},
        {"name":"One letter","input":{"p":"z"}}
    ],
    randomInput() {
        const half = Array.from({ length: 3 }, () => "aabc"[roll(4)]);
        return { p: half.join("") + (roll(2) ? "d" : "") + half.reverse().join("") };
    },
    code: `class Solution {
public:
    string breakPalindrome(string p) {
        int n = p.size() / 2;

        for (int i = 0; i < n; ++i)
            if (p[i] != 'a')
            {
                p[i] = 'a';
                return p;
            }

        p.back() = 'b';

        return p.size() < 2 ? "" : p;
    }
};`.split("\n"),
    trace
};
