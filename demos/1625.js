import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1625. Lexicographically Smallest String After Applying Operations";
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

function trace({ s, a, b }, branch) {
    if (!/^(\d\d){1,3}$/.test(s) || !Number.isInteger(a) || a < 1 || a > 9 ||
        !Number.isInteger(b) || b < 1 || b >= s.length) throw Error("Check digit count, increment and rotation.");
    const show = playback(branch ? "Two DFS branches" : "In-place DFS");
    const seen = new Set();
    const add = value => [...value].map((d, i) => i % 2 ? (+d + a) % 10 : d).join("");
    const rotate = value => value.slice(-b) + value.slice(0, -b);
    let best = s;
    function visit(value, before, op, depth) {
        if (seen.has(value)) return;
        seen.add(value);
        if (value < best) best = value;
        show(op, op === "ADD" ? "Add " + a + " at odd indices modulo 10." :
            op === "ROTATE" ? "Move the last " + b + " digits to the front." : "Insert the starting string.", () => [
            ["Before", [...before], [...before].map((_, i) =>
                (op === "ADD" ? i % 2 : op === "ROTATE" && i >= s.length - b) ? "brass" : "neutral")],
            ["New", [...value], "teal"], ["DFS", ["depth " + depth, "seen " + seen.size], "indigo"],
            ["Smallest", [...best], "emerald"]
        ]);
        if (branch) {
            visit(add(value), value, "ADD", depth + 1);
            visit(rotate(value), value, "ROTATE", depth + 1);
            return;
        }
        // Children mutate the same s that the next iteration uses.
        for (let i = 0; i < 10; i++) {
            const prior = s;
            s = add(s);
            visit(s, prior, "ADD", depth + 1);
        }
        for (let j = 0; j <= Math.floor(s.length / b); j++) {
            const prior = s;
            s = rotate(s);
            visit(s, prior, "ROTATE", depth + 1);
        }
    }
    visit(s, s, "START", 0);
    return show("COMPLETE", "First of " + seen.size + " distinct strings = " + best, () => [
        ["Smallest", [...best], "emerald"], ["First five", [...seen].sort().slice(0, 5)]
    ], best);
}

export default {
    id: 1625, title, stageOnly: true,
    subtitle: "Visit unseen strings depth first and keep the smallest entry.",
    fields: [
        {"key":"s","type":"text","label":"Digits (2, 4 or 6)","placeholder":"5525"},
        {"key":"a","type":"number","label":"Odd-index increment","placeholder":"9"},
        {"key":"b","type":"number","label":"Right rotation","placeholder":"2"}
    ],
    presets: [
        {"name":"Even rotation","input":{"s":"5525","a":9,"b":2}},
        {"name":"Swap parity","input":{"s":"74","a":5,"b":1}},
        {"name":"Leading zeros","input":{"s":"0011","a":5,"b":3}}
    ],
    randomInput() {
        return { s: Array.from({ length: 4 }, () => roll(10)).join(""), a: 5, b: 1 + roll(3) };
    },
    approaches: [
        { name: "DFS with in-place loops", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
    void rotate(string &s, int b)
    {
        reverse(begin(s), end(s));
        reverse(begin(s), begin(s) + b);
        reverse(begin(s) + b, end(s));
    }

    void add(string &s, int a)
    {
        for (int i = 1; i < s.size(); i += 2)
            s[i] = ((s[i] - '0' + a) % 10) + '0';
    }

    void dfs(string &s, int a, int b, set<string> &ss)
    {
        if (ss.count(s))
            return ;

        ss.insert(s);

        for (int i = 0; i < 10; ++i)
        {
            add(s, a);
            dfs(s, a, b, ss);
        }

        for (int j = 0; j <= s.size() / b; ++j)
        {
            rotate(s, b);
            dfs(s, a, b, ss);
        }
    }

public:
    string findLexSmallestString(string s, int a, int b) {
        set<string> ss;

        dfs(s, a, b, ss);

        return *begin(ss);
    }
};`.split("\n") },
        { name: "DFS with two branches", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
    string rotate(string s, int b)
    {
        reverse(begin(s), end(s));
        reverse(begin(s), begin(s) + b);
        reverse(begin(s) + b, end(s));

        return s;
    }

    string add(string s, int a)
    {
        for (int i = 1; i < s.size(); i += 2)
            s[i] = ((s[i] - '0' + a) % 10) + '0';

        return s;
    }

    void dfs(string s, int a, int b, set<string> &ss)
    {
        if (ss.count(s))
            return ;

        ss.insert(s);

        dfs(add(s, a), a, b, ss);
        dfs(rotate(s, b), a, b, ss);
    }

public:
    string findLexSmallestString(string s, int a, int b) {
        set<string> ss;

        dfs(s, a, b, ss);

        return *begin(ss);
    }
};`.split("\n") }
    ]
};
