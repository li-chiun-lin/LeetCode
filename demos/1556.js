import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1556. Thousand Separator";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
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
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 0 || n > 2147483647) throw Error("Use a nonnegative 32-bit integer.");
    const digits = [...String(n)], ret = [];
    let index = digits.length - 1;
    const build = () => [
        ["Digits", digits, digits.map((_, i) => i === index ? "brass" : "neutral")],
        ["Buffer", ret, ret.map(c => c === "." ? "teal" : "neutral")]
    ];
    for (let i = 0; i < digits.length; i++, index--) {
        ret.push(digits[index]);
        if (i % 3 === 2) {
            ret.push(".");
            show("GROUP", "Three digits collected. Append a dot.", build);
        } else {
            show("COPY", "Append digit " + digits[index] + " from the right.", build);
        }
    }
    if (ret.at(-1) === ".") {
        ret.pop();
        show("TRIM", "Drop the extra dot before reversing.", build);
    }
    ret.reverse();
    const result = ret.join("");
    return show("REVERSE", "Formatted number: " + result, build, result);
}

export default {
    id: 1556, title, stageOnly: true,
    subtitle: "Read digits from the right, add dots after triples, trim and reverse.",
    fields: [
        {"key":"n","type":"number","label":"Nonnegative integer","placeholder":"1234567"}
    ],
    presets: [
        {"name":"Two dots","input":{"n":1234567}},
        {"name":"Trim dot","input":{"n":100000}},
        {"name":"Zero","input":{"n":0}}
    ],
    randomInput() {
        return { n: roll(1000000000) };
    },
    code: `class Solution {
public:
    string thousandSeparator(int n) {
        string nn = to_string(n);
        int len = nn.size();
        string ret = "";

        for (int i = 0; i < len; ++i)
        {
            ret.push_back(nn[len - 1 - i]);
            if (i % 3 == 2)
                ret.push_back('.');
        }

        if (ret.back() == '.')
            ret.pop_back();

        reverse(ret.begin(), ret.end());

        return ret;
    }
};`.split("\n"),
    trace
};
