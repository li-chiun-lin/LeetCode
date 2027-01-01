import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "984. String Without AAA or BBB";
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
    if (![a, b].every(n => Number.isInteger(n) && n >= 0) || Math.max(a, b) > 2 * (Math.min(a, b) + 1))
        throw Error("Choose feasible nonnegative counts.");
    const show = playback();
    let ret = "", p = "", q = "";
    const build = () => [
        ["Left", ["a × " + a, "b × " + b], ["brass", "indigo"]],
        ["p, q", [p || "–", q || "–"], ["neutral", "teal"]],
        [ret.length > 12 ? "Last 12" : "String", [...ret.slice(-12)],
            [...ret.slice(-12)].map(c => c === "a" ? "brass" : "indigo")]
    ];
    show("START", "Compare the two remaining counts.", build);
    while (a || b) {
        const forced = ret.length >= 2 && p === q;
        const writeA = forced ? q === "b" : a >= b;
        if (writeA) {
            ret += "a";
            a--;
        } else {
            ret += "b";
            b--;
        }
        p = q;
        q = ret.at(-1);
        show("WRITE " + q, forced ? "Switch after two equal letters."
            : "Choose the larger count. Ties favor a.", build);
    }
    return show("COMPLETE", ret.length + " letters placed without a triple.", build, ret);
}

export default {
    id: 984, title, stageOnly: true,
    subtitle: "Choose the larger remaining count, breaking ties toward a. Switch letters after a double.",
    fields: [
        {"key":"a","type":"number","label":"Count of a","placeholder":"4"},
        {"key":"b","type":"number","label":"Count of b","placeholder":"1"}
    ],
    presets: [
        {"name":"More a","input":{"a":4,"b":1}},
        {"name":"More b","input":{"a":2,"b":5}},
        {"name":"Tie","input":{"a":3,"b":3}}
    ],
    randomInput() {
        const a = 1 + roll(6);
        return { a, b: a + roll(3) };
    },
    code: `class Solution {
public:
    string strWithout3a3b(int a, int b) {
        string ret = "";
        bool writeA = false;
        char p = 0;
        char q = 0;

        while (a || b)
        {
            if (ret.size() >= 2 && p == q)
                writeA = q == 'b';
            else
                writeA = a >= b;

            if (writeA)
            {
                ret.push_back('a');
                --a;
            }
            else
            {
                ret.push_back('b');
                --b;
            }

            p = q;
            q = ret.back();
        }

        return ret;
    }
};`.split("\n"),
    trace
};
