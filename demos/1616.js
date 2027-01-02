import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1616. Split Two Strings to Make Palindrome";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1616 Palindrome split" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ a, b }) {
    if (a.length !== b.length) throw Error("Choose strings of equal length.");
    const show = playback(), words = { a, b };
    let left, right, i, j, match;
    const build = () => ["a", "b"].map(key => {
        const chars = [...words[key]];
        return [key, chars, chars.map((_, p) =>
            (p === i && key === left) || (p === j && key === right)
                ? match ? "teal" : "crimson"
                : p > i && p < j ? "brass" : "neutral")];
    });
    function scan(x, y, lo, hi) {
        left = x;
        right = y;
        i = lo;
        j = hi;
        while (i < j) {
            match = words[x][i] === words[y][j];
            show(x === y ? "MIDDLE" : "CROSS", x + "[" + i + "] " + (match ? "=" : "!=") + " " + y + "[" + j + "]", build);
            if (!match) break;
            i++;
            j--;
        }
        return i >= j;
    }
    for (const [x, y] of [["a", "b"], ["b", "a"]]) {
        scan(x, y, 0, a.length - 1);
        const lo = i, hi = j;
        for (const key of ["a", "b"]) {
            if (scan(key, key, lo, hi)) {
                const cut = key === x ? hi + 1 : lo;
                const word = words[x].slice(0, cut) + words[y].slice(cut);
                return show("COMPLETE", "True. Split at " + cut + " with " + x + " first.",
                    () => [...build(), ["Joined", [...word], [...word].map((_, p) => p < cut ? "teal" : "emerald")]], true);
            }
        }
    }
    return show("COMPLETE", "False. Both orders failed.", build, false);
}

export default {
    id: 1616, title, stageOnly: true,
    subtitle: "Match opposite ends across strings. At the first mismatch test each remaining middle.",
    fields: [
        {"key":"a","type":"text","label":"First string","placeholder":"ulacfd"},
        {"key":"b","type":"text","label":"Second string","placeholder":"jizalu"}
    ],
    presets: [
        {"name":"Cross match","input":{"a":"ulacfd","b":"jizalu"}},
        {"name":"Reverse order","input":{"a":"jizalu","b":"ulacfd"}},
        {"name":"No split","input":{"a":"abc","b":"def"}},
        {"name":"Single letter","input":{"a":"x","b":"y"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 6 }, () => "abc"[roll(3)]).join("");
        return { a: word(), b: word() };
    },
    code: `class Solution {
    bool check(string &a, string &b, int i, int j)
    {
        while (i < j)
        {
            if (a[i] != b[j])
                return false;

            ++i;
            --j;
        }

        return true;
    }

public:
    bool checkPalindromeFormation(string a, string b) {
        int n = a.size();
        int i = 0;
        int j = n - 1;

        //find the break point of a_prefix and b_suffix.
        while (i < j)
        {
            if (a[i] != b[j])
                break;

            ++i;
            --j;
        }

        // check if it is valid if we switch to a or switch to b
        if (check(a, a, i, j) || check(b, b, i, j))
            return true;

        i = 0;
        j = n - 1;

        // find the break point of b_prefix and a_suffix.
        while (i < j)
        {
            if (b[i] != a[j])
                break;

            ++i;
            --j;
        }

        // check if it is valid if we switch to a or switch to b
        if (check(a, a, i, j) || check(b, b, i, j))
            return true;

        return false;
    }
};`.split("\n"),
    trace
};
