import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1297. Maximum Number of Occurrences of a Substring";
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
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(230, space / columns);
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

function trace({ s, maxLetters, minSize, maxSize }) {
    if (minSize < 1 || minSize > maxSize) throw Error("Check the window sizes.");
    const show = playback(), cnt = new Map(), hit = new Map();
    let l = 0, r = 0, best = 0, winner = "";
    function build() {
        const start = Math.max(0, l - 2);
        const letters = [...s.slice(start, r + 3)];
        const word = s.slice(l, r + 1);
        return [
            ["From " + start, letters, letters.map((_, i) => i + start >= l && i + start <= r ? "brass" : "neutral")],
            ["Distinct", [cnt.size + " / " + maxLetters], [cnt.size > maxLetters ? "crimson" : "teal"]],
            ["Window", [word, hit.get(word) ?? 0], ["brass", "teal"]],
            ["Best", [winner || "—", best], ["emerald", "emerald"]]
        ];
    }
    for (; r < s.length; r++) {
        cnt.set(s[r], (cnt.get(s[r]) ?? 0) + 1);
        if (r - l + 1 > minSize) {
            const c = s[l++];
            cnt.set(c, cnt.get(c) - 1);
            if (!cnt.get(c)) cnt.delete(c);
        }
        if (r - l + 1 < minSize) show("GROW", "Extend the window to " + minSize + " letters.", build);
        else if (cnt.size > maxLetters) show("SKIP", "Too many distinct letters.", build);
        else {
            const word = s.slice(l, r + 1);
            const freq = (hit.get(word) ?? 0) + 1;
            hit.set(word, freq);
            if (freq > best) winner = word;
            best = Math.max(best, freq);
            show("COUNT", "Count the window starting at index " + l + ".", build);
        }
    }
    r--;
    return show("COMPLETE", "Maximum frequency · " + best, build, best);
}

export default {
    id: 1297, title, stageOnly: true,
    subtitle: "Every longer valid substring has a valid minimum-length prefix at least as frequent.",
    fields: [
        {key: "s",type: "text",label: "Lowercase string",placeholder: "aababcaab"},
        {key: "maxLetters",type: "number",label: "Distinct letter limit",placeholder: "2"},
        {key: "minSize",type: "number",label: "Minimum size",placeholder: "3"},
        {key: "maxSize",type: "number",label: "Maximum size",placeholder: "4"}
    ],
    presets: [
        {name: "Repeated prefix",input: {s: "aababcaab",maxLetters: 2,minSize: 3,maxSize: 4}},
        {name: "Overlaps",input: {s: "aaaa",maxLetters: 1,minSize: 2,maxSize: 3}},
        {name: "No match",input: {s: "abcde",maxLetters: 1,minSize: 2,maxSize: 4}}
    ],
    randomInput() {
        const s = Array.from({length: 12}, () => "abc"[roll(3)]).join("");
        return { s, maxLetters: 1 + roll(3), minSize: 2 + roll(3), maxSize: 5 };
    },
    trace,
    code: `class Solution {
public:
    int maxFreq(string s, int maxLetters, int minSize, int maxSize) {
        int n = s.size();
        map<string, int> hit;
        map<char, int> cnt;
        int ans = 0;
        int l = 0;

        for (int r = 0; r < n; ++r)
        {
            ++ cnt[s[r]];

            if (r - l + 1 > minSize)
            {
                if (-- cnt[s[l]] == 0)
                    cnt.erase(s[l]);

                ++ l;
            }

            if (r - l + 1 == minSize && cnt.size() <= maxLetters)
                ans = max(ans, ++ hit[s.substr(l, r - l + 1)]);
        }

        return ans;
    }
};`.split("\n")
};
