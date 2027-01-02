import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1520. Maximum Number of Non-Overlapping Substrings";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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
    const show = playback();
    if (!/^[a-z]+$/.test(s)) throw Error("Use lowercase letters.");
    const first = {}, last = {}, answer = [];
    for (let i = 0; i < s.length; ++i) {
        first[s[i]] ??= i;
        last[s[i]] = i;
    }
    let end = -1, start = -1, upper = -1, cursor = -1;
    const build = () => [
        ["Letters", [...s], [...s].map((_, k) => k === cursor ? "brass" : k >= start && k <= upper ? "teal" : "neutral")],
        ["First", [...s].map(c => first[c])], ["Last", [...s].map(c => last[c])],
        ["Window", upper < 0 ? [] : [start, upper]],
        ["Chosen", answer, answer.map(() => "emerald")]
    ];
    show("BOUNDS", "Record first and last positions for every letter.", build);
    for (start = 0; start < s.length; ++start) {
        if (start !== first[s[start]]) continue;
        upper = last[s[start]];
        for (cursor = start; cursor <= upper; ++cursor) {
            const c = s[cursor];
            if (first[c] < start) {
                show("REJECT", c + " also occurs before index " + start + ".", build);
                upper = -1;
                break;
            }
            upper = Math.max(upper, last[c]);
            show("CHECK", "Include all copies of " + c + " through index " + upper + ".", build);
        }
        if (upper < 0) continue;
        cursor = -1;
        const append = start > end;
        if (append) answer.push("");
        end = upper;
        answer[answer.length - 1] = s.slice(start, end + 1);
        show(append ? "APPEND" : "REPLACE", append ? "Keep this disjoint interval." : "Shorten the last selection.", build);
    }
    upper = cursor = -1;
    return show("COMPLETE", answer.length + " disjoint substrings selected.", build, answer);
}

export default {
    id: 1520, title, stageOnly: true,
    subtitle: "Expand each first occurrence to cover all its letters. Replace overlapping selections.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"adefaddaccc"}
    ],
    presets: [
        {"name":"Nested","input":{"s":"adefaddaccc"}},
        {"name":"Crossing","input":{"s":"abab"}},
        {"name":"Separate","input":{"s":"abbaccd"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => "abcde"[roll(5)]).join("") };
    },
    code: `class Solution {
public:
    vector<string> maxNumOfSubstrings(string s) {
        int n = size(s);
        vector<int> l(26, INT_MAX), r(26, INT_MIN);
        vector<string> ans;

        auto check = [&](int i)
        {
            int ub = r[s[i] - 'a'];

            for (int j = i; j <= ub; ++j)
            {
                if (l[s[j] - 'a'] < i)
                    return -1;

                ub = max(ub, r[s[j] - 'a']);
            }

            return ub;
        };

        for (int i = 0; i < n; ++i)
        {
            l[s[i] - 'a'] = min(l[s[i] - 'a'], i);
            r[s[i] - 'a'] = i;
        }

        int j = -1;

        for (int i = 0; i < n; ++i)
        {
            if (i != l[s[i] - 'a'])
                continue;

            int jj = check(i);

            if (jj == -1)
                continue;

            if (i > j)
                ans.push_back("");

            j = jj;
            ans.back() = s.substr(i, j - i + 1);
        }

        return ans;
    }
};`.split("\n"),
    trace
};
