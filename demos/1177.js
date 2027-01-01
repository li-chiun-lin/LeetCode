import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1177. Can Make Palindrome from Substring";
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


function trace({ s, queries }, bits) {
    const show = playback(), answers = [];
    const hit = [bits ? 0 : Array(26).fill(0)];
    const alphabet = [..."abcdefghijklmnopqrstuvwxyz"];
    const output = () => [answers.length > 8 ? "Last 8" : "Answers", answers.slice(-8),
        answers.slice(-8).map(ok => ok ? "emerald" : "crimson")];
    for (let i = 0; i < s.length; i++) {
        const j = s.charCodeAt(i) - 97;
        if (bits) hit.push(hit[i] ^ (1 << j));
        else {
            hit.push(hit[i].slice());
            hit[i + 1][j]++;
        }
        show("PREFIX", (bits ? "Toggle " : "Count ") + s[i] + " at index " + i, () => {
            const letters = alphabet.filter((_, k) => bits ? hit[i+1] & (1 << k) : hit[i+1][k]);
            return [
                ["Prefix", [...s.slice(Math.max(0, i-9), i+1)], Array(10).fill("teal").fill("brass", Math.min(i,9))],
                [bits ? "Odd bits" : "Counts", letters.map(c => bits ? c : c + " × " + hit[i+1][c.charCodeAt(0)-97])]
            ];
        });
    }
    for (const [l, r, k] of typeof queries === "string" ? JSON.parse(queries) : queries) {
        if (l < 0 || r >= s.length || l > r) throw Error("Check the query bounds.");
        const mask = bits ? hit[r+1] ^ hit[l] : 0;
        const odd = alphabet.filter((_, j) => bits ? mask & (1 << j) : (hit[r+1][j] - hit[l][j]) % 2);
        const need = Math.floor(odd.length / 2);
        answers.push(need <= k);
        show(bits ? "XOR" : "SUBTRACT", "Pair " + odd.length + " odd letters · need " + need + " of " + k, () => [
            ["Range", [l + " … " + r, s.slice(l, Math.min(l+16, r+1))], ["brass","teal"]],
            ["Odd", odd, odd.map(() => "brass")], output()
        ]);
    }
    return show("COMPLETE", answers.filter(Boolean).length + " of " + answers.length + " ranges can form palindromes.", () => [output()], answers);
}

export default {
    id: 1177, title, stageOnly: true,
    subtitle: "Pair odd frequencies to find the minimum replacements.",
    fields: [
        { key: "s", type: "text", label: "Lowercase string", placeholder: "abcda" },
        { key: "queries", type: "text", label: "Queries [left, right, k] (JSON)", placeholder: "[[3,3,0],[1,2,0],[0,3,1],[0,3,2],[0,4,1]]" }
    ],
    presets: [
        { name: "Mixed ranges", input: { s: "abcda", queries: "[[3,3,0],[1,2,0],[0,3,1],[0,3,2],[0,4,1]]" } },
        { name: "Pairs", input: { s: "aabb", queries: "[[0,3,0],[1,2,0]]" } },
        { name: "Odd center", input: { s: "abc", queries: "[[0,2,1]]" } }
    ],
    randomInput() {
        return { s: Array.from({ length: 8 }, () => "abcde"[roll(5)]).join(""),
            queries: JSON.stringify(Array.from({ length: 4 }, () => [roll(4), 4 + roll(4), roll(3)])) };
    },
    approaches: [
        {
            name: "C++ · Prefix counts",
            code: `class Solution {
public:
    vector<bool> canMakePaliQueries(string s, vector<vector<int>>& queries) {
        int n = s.size();
        vector<vector<int>> hit(n + 1, vector<int>(26));

        for (int i = 0; i < n; ++i)
        {
            hit[i + 1] = hit[i];
            ++ hit[i + 1][s[i] - 'a'];
        }

        int m = queries.size();
        vector<bool> ret(m);

        for (int i = 0; i < m; ++i)
        {
            int d = 0;

            for (int j = 0; j < 26; ++j)
                d += (hit[queries[i][1] + 1][j] - hit[queries[i][0]][j]) % 2;

            ret[i] = d / 2 <= queries[i][2];
        }

        return ret;
    }
};`.split("\n"),
            trace: input => trace(input, false)
        },
        {
            name: "C++ · Parity masks",
            code: `class Solution {
public:
    vector<bool> canMakePaliQueries(string s, vector<vector<int>>& queries) {
        int mask = 0;
        vector<int> hit(1);

        for (char c : s)
            hit.push_back(mask ^= 1 << (c - 'a'));

        vector<bool> ret;

        for (auto& q : queries)
            ret.push_back(__builtin_popcount(hit[q[1] + 1] ^ hit[q[0]]) / 2 <= q[2]);

        return ret;
    }
};`.split("\n"),
            trace: input => trace(input, true)
        }
    ]
};
