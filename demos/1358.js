import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1358. Number of Substrings Containing All Three Characters";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

export function trace({ s }) {
    if (!/^[abc]+$/.test(s)) throw Error("Use only a, b and c.");
    const show = playback(), counts = [0, 0, 0];
    let left = 0, right = 0, total = 0;
    const build = () => {
        const start = Math.max(0, right - 11);
        const letters = [...s.slice(start, start + 12)];
        return ["Total " + total,
            ["s[" + start + "…]", letters, letters.map((_, i) => i + start < left ? "emerald"
                : i + start === right ? "brass" : i + start < right ? "teal" : "neutral")],
            ["Bounds", ["L " + left, "R " + right], ["teal", "brass"]],
            ["Counts", counts.map((v, i) => "abc"[i] + " × " + v), counts.map(v => v ? "teal" : "crimson")],
            ["Starts < L", [left], ["emerald"]]
        ];
    };
    for (; right < s.length; right++) {
        counts[s.charCodeAt(right) - 97]++;
        show("EXPAND", "Include " + s[right] + " at index " + right + ".", build);
        while (counts.every(v => v > 0)) {
            counts[s.charCodeAt(left++) - 97]--;
            show("SHRINK", "All three present before removal · advance L.", build);
        }
        total += left;
        show("COUNT", "Add " + left + " valid starts for this right edge.", build);
    }
    right--;
    return show("COMPLETE", "Substrings with all three letters · " + total, build, total);
}

export default {
    id: 1358, title, stageOnly: true,
    subtitle: "Shrink each valid window until a letter disappears. Count starts before the new left edge.",
    fields: [
        {key: "s", type: "text", label: "String of a, b and c"}
    ],
    presets: [
        {name: "Repeated", input: {s: "abcabc"}},
        {name: "Many starts", input: {s: "aaabc"}},
        {name: "Missing c", input: {s: "abbba"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "abc"[roll(3)]).join("") };
    },
    code: `class Solution {
public:
    int numberOfSubstrings(string s)
    {
        vector<int> char_count(3, 0); // Tracks occurrences of 'a', 'b', and 'c'
        int substring_count = 0;
        int left = 0; // Left pointer for the sliding window

        // Expand the right pointer over the string
        for (int right = 0; right < s.size(); ++right)
        {
            ++char_count[s[right] - 'a']; // Increase count of current character

            // Try to shrink the window from the left until it is no longer valid
            while (char_count[0] > 0 && char_count[1] > 0 && char_count[2] > 0)
            {
                --char_count[s[left] - 'a']; // Remove the leftmost character
                ++left; // Move the left pointer forward
            }

            // All substrings ending at \`right\` and starting at any index before \`left\` are valid
            substring_count += left;
        }

        return substring_count;
    }
};`.split("\n"),
    trace
};
