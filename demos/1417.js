import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1417. Reformat The String";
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
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1417 · Reformat"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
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
    if (!/^[a-z0-9]*$/.test(s)) throw Error("Use lowercase letters and digits.");
    const letters = [], digits = [], output = [];
    let pos = 0;
    const tone = c => /[a-z]/.test(c) ? "teal" : "brass";
    const build = () => [
        ["Input", [...s], [...s].map((c, i) => i <= pos ? tone(c) : "neutral")],
        ["Letters", letters, letters.map(tone)],
        ["Digits", digits, digits.map(tone)],
        ["Output", output, output.map(tone)]
    ];
    for (const c of s) {
        const group = /[a-z]/.test(c) ? letters : digits;
        group.push(c);
        show("GROUP", "Append " + c + (group === letters ? " to letters." : " to digits."), build);
        pos++;
    }
    if (Math.abs(digits.length - letters.length) > 1)
        return show("IMPOSSIBLE", 'Counts differ by more than one. Return "".', build, "");
    const [first, second] = letters.length > digits.length ? [letters, digits] : [digits, letters];
    show("START", first === letters ? "More letters. Start with a letter." : "At least as many digits. Start with a digit.", build);
    let i = 0;
    for (; i < second.length; ++i) {
        output.push(first[i], second[i]);
        show("PAIR", "Append " + first[i] + second[i] + " in order.", build);
    }
    for (; i < first.length; ++i) {
        output.push(first[i]);
        show("TAIL", "Append the remaining " + first[i] + ".", build);
    }
    return show("COMPLETE", "Alternating string = " + output.join(""), build, output.join(""));
}

export default {
    id: 1417, title, stageOnly: true,
    subtitle: "Keep the original order within each group. Start with the larger group, choosing digits on ties.",
    fields: [
        {"key":"s","type":"text","label":"Letters and digits","placeholder":"a0b1c2"}
    ],
    presets: [
        {"name":"Tie","input":{"s":"a0b1c2"}},
        {"name":"Extra letter","input":{"s":"abc12"}},
        {"name":"Impossible","input":{"s":"abcd1"}},
        {"name":"Extra digit","input":{"s":"23x"}}
    ],
    randomInput() {
        return { s: "ab" + roll(10) + "c" + roll(10) + ["", "7", "54"][roll(3)] };
    },
    code: `class Solution {
public:
    string reformat(string s) {
        string a = "";
        string d = "";

        for (char c : s)
        {
            if (isalpha(c))
                a += c;
            else
                d += c;
        }

        int diff = d.size() - a.size();

        if (abs(diff) > 1)
            return "";

        string ret = "";
        int i = 0;

        if (a.size() > d.size())
        {
            while (i < d.size())
            {
                ret += a[i];
                ret += d[i];
                i ++;
            }

            while (i < a.size())
                ret += a[i ++];
        }
        else
        {
            while (i < a.size())
            {
                ret += d[i];
                ret += a[i];
                i ++;
            }

            while (i < d.size())
                ret += d[i ++];
        }

        return ret;
    }
};`.split("\n"),
    trace
};
