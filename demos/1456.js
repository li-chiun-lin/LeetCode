import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1456. Maximum Number of Vowels in a Substring of Given Length";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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

function trace({ s, k }) {
    if (!Number.isInteger(k) || k < 1 || k > s.length) throw Error("Choose a window within the string.");
    const show = playback("Vowel window"), v = [...s].map(c => Number("aeiou".includes(c)));
    let left = 0, right = k - 2, count = 0, best = 0;
    function build() {
        const start = Math.max(0, right - 15);
        const flags = v.slice(start, start + 16);
        const colors = flags.map((x, i) => i + start < left || i + start > right ? "neutral" : x ? "teal" : "brass");
        return [
            ["Letters", [...s.slice(start, start + 16)], colors],
            ["Vowels", flags, colors],
            ["Count", [count], "teal"], ["Best", [best], "emerald"]
        ];
    }
    for (let i = 0; i < k - 1; i++) count += v[i];
    show("PRELOAD", "Count the first " + (k - 1) + " letters.", build);
    for (right = k - 1; right < s.length; right++) {
        count += v[right];
        best = Math.max(best, count);
        show("WINDOW", "Indices " + left + "–" + right + " contain " + count + " vowels.", build);
        count -= v[left++];
        show("REMOVE", "Drop " + s[left - 1] + " from the left.", build);
    }
    return show("COMPLETE", "Maximum in " + k + " letters = " + best, build, best);
}

export default {
    id: 1456, title, stageOnly: true,
    subtitle: "Mark vowels, add the right edge, record the maximum and subtract the left edge.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"abciiidef"},
        {"key":"k","type":"number","label":"Window length","placeholder":"3"}
    ],
    presets: [
        {"name":"Middle peak","input":{"s":"abciiidef","k":3}},
        {"name":"Single letter","input":{"s":"aeiou","k":1}},
        {"name":"No vowels","input":{"s":"rhythm","k":6}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "aeioubcdfgh"[roll(11)]).join(""), k: 2 + roll(4) };
    },
    code: `class Solution {
public:
    int maxVowels(string s, int k) {
        int n = s.size();
        vector<int> v(n);

        for (int i = 0; i < n; ++i)
            if (s[i] == 'a' || s[i] == 'e' || s[i] == 'i' || s[i] == 'o' || s[i] == 'u')
                v[i] = 1;

        int ret = 0;
        int cnt = 0;

        for (int i = 0; i < k - 1; ++i)
            cnt += v[i];

        for (int i = k - 1; i < n; ++i)
        {
            cnt += v[i];
            ret = max(ret, cnt);
            cnt -= v[i - k + 1];
        }

        return ret;
    }
};`.split("\n"),
    trace
};
