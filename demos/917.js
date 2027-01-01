import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "917. Reverse Only Letters";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function trace({ s }) {
    const show = playback(), chars = [...s];
    const letter = c => /[a-zA-Z]/.test(c);
    let i = 0, j = chars.length - 1;
    function build() {
        const ids = chars.map((_, p) => p);
        const visible = ids.length <= 16 ? ids : [...ids.slice(Math.max(0, i - 3), i + 4),
            ...ids.slice(Math.max(i + 4, j - 3), j + 4)];
        return { rows: [
            ["Index", visible, [], 40],
            ["Original", visible.map(p => s[p]), [], 40],
            ["Current", visible.map(p => chars[p]), visible.map(p =>
                p === i || p === j ? "brass" : !letter(chars[p]) ? "indigo" : p < i || p > j ? "teal" : "neutral"), 40],
            ["Pointers", ["i = " + i, "j = " + j], ["brass", "brass"], 90]
        ] };
    }
    show("START", "Gold marks the two pointers.", build);
    while (i < j) {
        if (!letter(chars[i])) {
            show("SKIP LEFT", "Leave index " + i + " fixed and advance i.", build);
            i++;
        } else if (!letter(chars[j])) {
            show("SKIP RIGHT", "Leave index " + j + " fixed and retreat j.", build);
            j--;
        } else {
            [chars[i], chars[j]] = [chars[j], chars[i]];
            show("SWAP", "Exchange letters at " + i + " and " + j + ".", build);
            i++;
            j--;
        }
    }
    return show("COMPLETE", "Pointers met or crossed. All letters are reversed.", build, chars.join(""));
}

export default {
    id: 917, title, stageOnly: true,
    subtitle: "Move inward from both ends, skipping punctuation and swapping only English letters.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"ab-cd"}
    ],
    presets: [
        {"name":"Hyphen","input":{"s":"ab-cd"}},
        {"name":"Mixed case","input":{"s":"a-bC-dEf-ghIj"}},
        {"name":"Fixed digits","input":{"s":"1A!b2"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "aBc-x!5Z"[roll(8)]).join("") };
    },
    code: `class Solution {
public:
    string reverseOnlyLetters(string s) {
        int i = 0;
        int j = s.size() - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (i < j)
        {
            if (! isalpha(s[i]))
                ++ i;
            else if (! isalpha(s[j]))
                -- j;
            else
                swap(s[i ++], s[j --]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
};`.split("\n"),
    trace
};
