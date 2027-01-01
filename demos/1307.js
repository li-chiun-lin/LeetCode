import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1307. Verbal Arithmetic Puzzle";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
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

export function trace({ words, result }) {
    const terms = JSON.parse(words), show = playback();
    if (!Array.isArray(terms) || terms.length < 2 || ![...terms, result].every(w => typeof w === "string" && /^[A-Z]+$/.test(w)))
        throw Error("Enter uppercase words.");
    const leading = new Set(), used = Array(10).fill(false), val = {};
    const reverse = w => [...w].reverse().join("");
    const build = (j, sum) => () => [
        ...[...terms, result].map((w, i) => [
            (i === terms.length ? "= " : i ? "+ " : "") + w,
            [...w].map(c => val[c] ?? c),
            [...w].map((c, k) => k === w.length - j - 1 ? "brass" : val[c] != null ? "teal" : "neutral")
        ]),
        ["Digits", Object.entries(val).map(([c, d]) => c + "=" + d)],
        ...(j < 0 ? [] : [["Column", [j + 1, "Sum " + sum], ["brass", "indigo"]]])
    ];
    const addends = [];
    for (const w of terms) {
        if (w.length > result.length) return show("TOO LONG", "An addend is longer than the sum.", build(-1), false);
        addends.push(reverse(w));
        if (w.length > 1) leading.add(w[0]);
    }
    const target = reverse(result);
    if (result.length > 1) leading.add(result[0]);

    function dfs(j, i, sum) {
        if (j === target.length) return sum === 0;
        const check = i === terms.length;
        if (!check && j >= addends[i].length) return dfs(j, i + 1, sum);
        const c = check ? target[j] : addends[i][j];
        const rem = sum % 10, carry = Math.floor(sum / 10);
        if (check && rem === 0 && leading.has(c)) return false;
        if (val[c] != null) {
            if (!check) return dfs(j, i + 1, sum + val[c]);
            show("CHECK", c + " must equal " + rem + ".", build(j, sum));
            return val[c] === rem && dfs(j + 1, 0, carry);
        }
        const first = check ? rem : Number(leading.has(c));
        for (let d = first; d <= (check ? rem : 9); d++) {
            if (used[d]) continue;
            used[d] = true;
            val[c] = d;
            show(check ? "CARRY" : "ASSIGN", c + " = " + d + (check ? " · carry " + carry : ""), build(j, check ? sum : sum + d));
            if (check ? dfs(j + 1, 0, carry) : dfs(j, i + 1, sum + d)) return true;
            used[d] = false;
            delete val[c];
            show("UNDO", "Release " + d + " after a failed branch.", build(j, sum));
        }
        return false;
    }
    const ok = dfs(0, 0, 0);
    return show("COMPLETE", ok ? "All columns agree with no carry left." : "No assignment satisfies the sum.", build(-1), ok);
}

export default {
    id: 1307, title, stageOnly: true,
    subtitle: "Assign unused digits from the units column onward. Carry the quotient into the next column.",
    fields: [
        {"key":"words","type":"text","label":"Addends (JSON)","placeholder":"[\"AB\",\"AB\"]"},
        {"key":"result","type":"text","label":"Sum word","placeholder":"CC"}
    ],
    presets: [
        {"name":"Double","input":{"words":"[\"AB\",\"AB\"]","result":"CC"}},
        {"name":"Carry","input":{"words":"[\"AA\",\"AA\"]","result":"BCD"}},
        {"name":"Impossible","input":{"words":"[\"AB\",\"BA\"]","result":"AB"}}
    ],
    randomInput() {
        const word = () => "ABC"[roll(3)] + "ABC"[roll(3)];
        return { words: JSON.stringify([word(), word()]), result: word() };
    },
    code: `class Solution {
public:
    bool isSolvable(vector<string>& words, string result) {
        vector<int> val(26, -1);
        vector<bool> used(10);
        vector<bool> leading(26);
        int n = size(words);
        int m = size(result);

        for (auto& w : words)
        {
            // this length check is necessary
            if (size(w) > m)
                return false;

            reverse(begin(w), end(w));

            // those characters are not allowed to be 0
            if (size(w) > 1)
                leading[w.back() - 'A'] = true;
        }

        reverse(begin(result), end(result));

        if (size(result) > 1)
            leading[result.back() - 'A'] = true;

        function<bool(int, int, int)> dfs = [&](int j, int i, int accu)
        {
            // end case
            if (j == m)
            {
                return accu == 0;
            }
            // case: end of all words => check result
            else if (i == n)
            {
                int rem = accu % 10;
                int carry = accu / 10;
                int idx = result[j] - 'A';

                // leading 0 not allowed
                if (rem == 0 && leading[idx])
                    return false;

                // if the current digit of \`result' is not set, we try to set it to \`rem'
                if (val[idx] == -1)
                {
                    // \`rem' is set by some other character.
                    if (used[rem])
                        return false;

                    used[rem] = true;
                    val[idx] = rem;

                    // go to next digit
                    if (dfs(j + 1, 0, carry))
                        return true;

                    // backtracking
                    used[rem] = false;
                    val[idx] = -1;

                    return false;
                }

                // if the current digit is set to correct \`rem', go to next digit.
                // or otherwise return false.
                return val[idx] == rem ? dfs(j + 1, 0, carry) : false;
            }
            else
            {
                // skip if the current word is too short.
                if (j >= size(words[i]))
                    return dfs(j, i + 1, accu);

                int idx = words[i][j] - 'A';

                // if the current character of word[i] is not set,
                if (val[idx] == -1)
                {
                    // avoid leading 0
                    for (int d = leading[idx] ? 1 : 0; d <= 9; ++d)
                    {
                        if (used[d])
                            continue;

                        used[d] = true;
                        val[idx] = d;

                        // go to next word
                        if (dfs(j, i + 1, accu + d))
                            return true;

                        // backtracking
                        used[d] = false;
                        val[idx] = -1;
                    }

                    return false;
                }
                // if the current character is set to digit \`d',
                // accumuate and go to next word.
                else
                    return dfs(j, i + 1, accu + val[idx]);
            }
        };

        return dfs(0, 0, 0);
    }
};`.split("\n"),
    trace
};
