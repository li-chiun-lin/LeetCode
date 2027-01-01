import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1286. Iterator for Combination";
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

function bit(n) {
    let count = 0;
    while (n) {
        count += n & 1;
        n >>= 1;
    }
    return count;
}

export function trace({ characters, combinationLength: len, ops }) {
    const chars = [...characters];
    if (!/^[a-z]{1,15}$/.test(characters) || chars.some((c, i) => i && c <= chars[i - 1]) ||
        !Number.isInteger(len) || len < 1 || len > chars.length)
        throw Error("Use sorted distinct lowercase letters and a valid length.");
    const show = playback(), result = [], least = (1 << len) - 1;
    let cur = 1 << chars.length;
    function rows() {
        const bits = chars.map((_, i) => (cur >> (chars.length - i - 1)) & 1);
        const colors = bits.map(b => b ? "brass" : "neutral");
        return [
            ["Cursor", [cur, "Least " + least, "Need " + len]],
            ["Letters", chars, colors], ["Mask", bits, colors],
            [result.length > 6 ? "Last 6" : "Returns", result.slice(-6).map(v => JSON.stringify(v))]
        ];
    }
    function next() {
        while (--cur >= least) {
            if (bit(cur) !== len) {
                show("SKIP", "The set bit count must equal " + len + ".", rows);
                continue;
            }
            let str = "", mask = 1 << chars.length;
            for (const c of chars) {
                mask >>= 1;
                if (cur & mask) str += c;
            }
            return str;
        }
        return "";
    }
    for (const raw of ops.split(";")) {
        const op = raw.replace(/\s/g, "");
        if (!op) continue;
        if (op !== "next()" && op !== "hasNext()") throw Error("Use next() or hasNext().");
        const value = op === "next()" ? next() : cur > least;
        result.push(value);
        show(op === "next()" ? "NEXT" : "HAS NEXT", op + " → " + JSON.stringify(value), rows);
    }
    return show("COMPLETE", result.length + " calls processed.", rows, result);
}

export default {
    id: 1286, title, stageOnly: true,
    subtitle: "Scan masks in descending order. Read selected letters from the highest bit down.",
    fields: [
        {"key":"characters","type":"text","label":"Sorted distinct letters","placeholder":"abc"},
        {"key":"combinationLength","type":"number","label":"Length","placeholder":"2"},
        {"key":"ops","type":"text","label":"Calls separated by semicolons","placeholder":"next(); hasNext(); next(); next(); hasNext()"}
    ],
    presets: [
        {"name":"All pairs","input":{"characters":"abc","combinationLength":2,"ops":"next(); hasNext(); next(); next(); hasNext()"}},
        {"name":"One choice","input":{"characters":"xyz","combinationLength":3,"ops":"hasNext(); next(); hasNext()"}},
        {"name":"Single letters","input":{"characters":"aceg","combinationLength":1,"ops":"next(); next(); hasNext()"}}
    ],
    randomInput() {
        const characters = "abcdefg".slice(0, 3 + roll(5));
        return { characters, combinationLength: 1 + roll(characters.length - 1),
            ops: "hasNext(); next(); next(); hasNext(); next(); hasNext()" };
    },
    code: `class CombinationIterator {
    string chars;
    int len;
    int cur;
    int least;
public:
    int bit(int n)
    {
        int cnt = 0;
        while (n)
        {
            cnt += n & 1;
            n >>= 1;
        }

        return cnt;
    }

    CombinationIterator(string characters, int combinationLength) {
        chars = characters;
        len = combinationLength;
        cur = 1 << characters.size();
        least = (1 << len) - 1;
    }

    string next() {

        while (-- cur >= least)
        {
            if (bit(cur) != len)
                continue;

            int c = cur;
            string str = "";
            int mask = 1 << chars.size();

            for (int i = 0; i < chars.size(); ++i)
            {
                mask >>= 1;

                if (c & mask)
                    str += chars[i];
            }

            return str;
        }

        return "";
    }

    bool hasNext() {
        return cur > least;
    }
};`.split("\n"),
    trace
};
