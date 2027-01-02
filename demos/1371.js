import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1371. Find the Longest Substring Containing Vowels in Even Counts";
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
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ s }) {
    if (!/^[a-z]+$/.test(s)) throw Error("Enter lowercase letters.");
    const show = playback(), hit = new Map([[0, -1]]);
    const vowels = [..."aeiou"], bit = c => 1 << (c.charCodeAt(0) - 97);
    let mask = 0, best = 0, end = -1, i = -1;
    function build() {
        const start = Math.max(0, i - 11);
        const chars = [...s.slice(start, start + 12)];
        return [
            ["Scan", chars, chars.map((_, j) => start + j === i ? "brass" :
                start + j > hit.get(mask) && start + j < i ? "teal" : "neutral")],
            ["Parity", vowels.map(c => c + ((mask & bit(c)) ? " 1" : " 0")),
                vowels.map(c => mask & bit(c) ? "brass" : "teal")],
            ["Mask", [mask, "First " + hit.get(mask)], ["indigo", "teal"]],
            ["Best", [best, best ? "[" + (end - best + 1) + ", " + end + "]" : "∅"], ["emerald", "emerald"]]
        ];
    }
    show("SEED", "The empty prefix has mask zero at index −1.", build);
    for (i = 0; i < s.length; i++) {
        if (vowels.includes(s[i])) mask ^= bit(s[i]);
        const first = hit.get(mask);
        if (first === undefined) {
            hit.set(mask, i);
            show("NEW MASK", "Save the first occurrence at index " + i + ".", build);
        } else {
            if (i - first > best) {
                best = i - first;
                end = i;
            }
            show("REPEAT", "Equal masks enclose " + (i - first) + " characters.", build);
        }
    }
    i = s.length - 1;
    return show("COMPLETE", "Longest even-vowel span · " + best, build, best);
}

export default {
    id: 1371, title, stageOnly: true,
    subtitle: "Equal prefix masks enclose an even count of every vowel. Keep the first index of each mask.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"eleetminicoworoep"}
    ],
    presets: [
        {"name":"Repeated mask","input":{"s":"eleetminicoworoep"}},
        {"name":"No vowels","input":{"s":"bcbcbc"}},
        {"name":"Distinct vowels","input":{"s":"aeiou"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 14 }, () => "aeioubcdr"[roll(9)]).join("") };
    },
    code: `class Solution {
    bool isvowel(char c)
    {
        return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
    }
public:
    int findTheLongestSubstring(string s) {
        int n = s.size();
        int mask = 0;
        int ret = 0;
        int j = 0;
        map<int, int> hit;

        // key
        hit[0] = -1;

        for (int i = 0; i < n; ++i)
        {
            if (isvowel(s[i]))
                mask ^= 1 << (s[i] - 'a');

            // key
            if (hit.find(mask) != hit.end())
                ret = max(ret, i - hit[mask]);
            else
                hit[mask] = i;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
