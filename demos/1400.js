import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1400. Construct K Palindrome Strings";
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
                const left = width === 420 ? 120 : 168;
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
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ s, k }) {
    const show = playback(), frequency = new Map(), odds = new Set();
    function build(active, pos) {
        const keys = [...frequency.keys()];
        const colors = keys.map(c => c === active ? "brass" : odds.has(c) ? "teal" : "neutral");
        const offset = Math.max(0, (pos ?? s.length - 1) - 19);
        const chars = [...s.slice(offset, offset + 20)];
        return [
            ["String", chars, chars.map((_, i) => offset + i === pos ? "brass" : "neutral")],
            ["Length", [s.length, "k = " + k]],
            ["Letter", keys, colors],
            ["Count", keys.map(c => frequency.get(c)), colors],
            ["Odd", [odds.size], ["teal"]]
        ];
    }
    if (s.length < k) return show("TOO SHORT", "Fewer than k letters. Return false.", build, false);
    show("LENGTH", "Enough letters for " + k + " strings.", build);
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        frequency.set(c, (frequency.get(c) || 0) + 1);
        show("COUNT", c + " now occurs " + frequency.get(c) + " times.", () => build(c, i));
    }
    for (const [c, count] of frequency) {
        if (count % 2) odds.add(c);
        show(count % 2 ? "ODD" : "EVEN", c + (count % 2 ? " needs a center." : " forms pairs."), () => build(c));
    }
    const result = odds.size <= k;
    return show("COMPLETE", odds.size + (result ? " ≤ " : " > ") + k + ". Return " + result + ".", build, result);
}

export default {
    id: 1400, title, stageOnly: true,
    subtitle: "Check the length first. Each odd character count needs a separate palindrome center.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"annabelle"},
        {"key":"k","type":"number","label":"Palindromes","placeholder":"2"}
    ],
    presets: [
        {"name":"Enough centers","input":{"s":"annabelle","k":2}},
        {"name":"Too many odds","input":{"s":"leetcode","k":3}},
        {"name":"Too short","input":{"s":"ab","k":3}},
        {"name":"All pairs","input":{"s":"aabb","k":4}}
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abcde"[roll(5)]).join(""), k: 1 + roll(5) };
    },
    code: `class Solution {
public:
    bool canConstruct(string s, int k) {
        // If the number of characters is less than k, it's impossible to form k palindromes
        if (s.size() < k) {
            return false;
        }

        // Count the frequency of each character in the string
        unordered_map<char, int> frequency;
        for (char c : s) {
            ++frequency[c];
        }

        // Count the number of characters with odd frequencies
        int oddCount = 0;
        for (const auto& [character, count] : frequency) {
            if (count % 2 != 0) {
                ++oddCount;
            }
        }

        // To form k palindromes:
        // - The number of characters with odd frequencies (oddCount) must not exceed k
        // - The total number of characters must be sufficient to form k palindromes
        return oddCount <= k;
    }
};`.split("\n"),
    trace
};
