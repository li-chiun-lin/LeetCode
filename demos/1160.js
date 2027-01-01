import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1160. Find Words That Can Be Formed by Characters";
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
                    const pitch = Math.min(180, space / columns);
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

export function trace({ words, chars }) {
    const show = playback(), hist = Array(26).fill(0);
    const index = c => c.charCodeAt(0) - 97;
    for (const c of chars) hist[index(c)]++;
    let total = 0;
    const good = [];
    for (const word of JSON.parse(words)) {
        const counts = Array(26).fill(0);
        let valid = word.length <= chars.length;
        const build = () => {
            const letters = [...new Set(chars + word)].sort();
            const colors = letters.map(c => counts[index(c)] > hist[index(c)] ? "crimson"
                : counts[index(c)] ? "teal" : "neutral");
            return [
                ["Word", [word], [valid ? "emerald" : "crimson"]],
                ["Supply", letters.map(c => c + "×" + hist[index(c)]), colors],
                ["Used", letters.map(c => c + "×" + counts[index(c)]), colors],
                ["Total", [total], ["emerald"]]
            ];
        };
        if (!valid) {
            show("SKIP", "The word is longer than the supply.", build);
            continue;
        }
        for (const c of word) {
            const i = index(c);
            valid = ++counts[i] <= hist[i];
            show("COUNT", c + " · need " + counts[i] + " of " + hist[i] + " available.", build);
            if (!valid) break;
        }
        if (valid) {
            good.push(word);
            total += word.length;
            show("ACCEPT", "Add " + word.length + " letters to the total.", build);
        }
    }
    return show("COMPLETE", good.length + " words contribute " + total + " letters.", () => [
        [good.length > 6 ? "Last 6" : "Good", good.slice(-6)], ["Total", [total], ["emerald"]]
    ], total);
}

export default {
    id: 1160, title, stageOnly: true,
    subtitle: "Compare fresh word counts with the available letters. Stop at the first shortage.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"cat\",\"bt\",\"hat\",\"tree\"]"},
        {"key":"chars","type":"text","label":"Available letters","placeholder":"atach"}
    ],
    presets: [
        {"name":"Reuse letters","input":{"words":"[\"cat\",\"bt\",\"hat\",\"tree\"]","chars":"atach"}},
        {"name":"Double letters","input":{"words":"[\"book\",\"boo\",\"ok\"]","chars":"bok"}},
        {"name":"Long word","input":{"words":"[\"aa\",\"a\",\"aaa\"]","chars":"aa"}}
    ],
    randomInput() {
        const word = n => Array.from({ length: n }, () => "abc"[roll(3)]).join("");
        return { words: JSON.stringify(Array.from({ length: 5 }, () => word(1 + roll(5)))), chars: word(5) };
    },
    code: `class Solution {
public:
    int countCharacters(vector<string>& words, string chars) {
        vector<int> hist(26);
        int ret = 0;

        for (char c : chars)
            ++ hist[c - 'a'];

        for (string &w : words)
        {
            if (w.size() > chars.size())
                continue;

            vector<int> h(26);
            bool flag = true;

            for (char c : w)
            {
                int idx = c - 'a';
                ++ h[idx];

                if (h[idx] > hist[idx])
                {
                    flag = false;
                    break;
                }
            }

            if (flag)
                ret += w.size();
        }

        return ret;
    }
};`.split("\n"),
    trace
};
