import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "989. Add to Array-Form of Integer";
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

function trace({ num, k }) {
    if (!Number.isSafeInteger(k) || k < 0 || !num.every(d => Number.isInteger(d) && d >= 0 && d <= 9))
        throw Error("Supply decimal digits and a nonnegative integer.");
    const show = playback(), ret = [];
    let carry = k;
    function emit(j) {
        const digit = j >= 0 ? num[j] : 0;
        const before = carry;
        carry += digit;
        ret.push(carry % 10);
        carry = Math.floor(carry / 10);
        show(j >= 0 ? "DIGIT " + j : "CARRY", "Write the units digit and keep the quotient.", () => [
            ["Add", [before + " + " + digit + " = " + (before + digit)], ["brass"]],
            ["Carry", [carry], ["indigo"]],
            ["Reversed", ret.slice(-12), ret.slice(-12).map((_, i, a) => i === a.length - 1 ? "teal" : "neutral")]
        ]);
    }
    show("START", "Use k as the initial carry.", () => [
        ["Digits", num.slice(-12)], ["Carry", [carry], ["brass"]]
    ]);
    for (let j = num.length - 1; j >= 0; j--) emit(j);
    while (carry) emit(-1);
    ret.reverse();
    return show("REVERSE", "Reverse the digits into reading order.", () => [
        [ret.length > 12 ? "First 12" : "Sum", ret.slice(0, 12), Array(12).fill("emerald")]
    ], ret);
}

export default {
    id: 989, title, stageOnly: true,
    subtitle: "Start the carry at k, emit digits from right to left, then reverse the output.",
    fields: [
        {"key":"num","type":"array","label":"Digits","placeholder":"1,2,0,0"},
        {"key":"k","type":"number","label":"Integer to add","placeholder":"34"}
    ],
    presets: [
        {"name":"Ordinary sum","input":{"num":[1,2,0,0],"k":34}},
        {"name":"Carry chain","input":{"num":[9,9,9],"k":1}},
        {"name":"Longer addend","input":{"num":[0],"k":806}}
    ],
    randomInput() {
        return { num: [1 + roll(9), roll(10), roll(10), roll(10)], k: 1 + roll(9999) };
    },
    code: `class Solution {
public:
    vector<int> addToArrayForm(vector<int>& num, int k) {
        vector<int> ret(num.size());
        int i = 0;
        int c = k;

        for (int j = num.size() - 1; j >= 0; --j)
        {
            c += num[j];
            ret[i] = c % 10;
            c /= 10;
            ++ i;
        }

        while (c)
        {
            ret.push_back(c % 10);
            c /= 10;
        }

        reverse(ret.begin(), ret.end());

        return ret;
    }
};`.split("\n"),
    trace
};
