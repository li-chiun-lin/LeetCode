import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "972. Equal Rational Numbers";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);

                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ s, t }) {
    const show = playback(), rows = [];
    function convert(value, key) {
        if (!/^\d+(?:\.\d*(?:\(\d+\))?)?$/.test(value)) throw Error("Use decimals such as 1.2(34).");
        const dot = value.indexOf("."), open = value.indexOf("(");
        const whole = value.slice(0, dot < 0 ? value.length : dot);
        const fixed = dot < 0 ? "" : value.slice(dot + 1, open < 0 ? value.length : open);
        const cycle = open < 0 ? "" : value.slice(open + 1, -1);
        rows.push([key + " parts", [whole, fixed || "–", cycle || "–"], ["neutral", "indigo", "brass"]]);
        show("SPLIT", value + " · integer, fixed digits, cycle", () => ({ rows }));
        let d = cycle ? 10n ** BigInt(cycle.length) - 1n : 1n;
        let n = BigInt(cycle) + BigInt(fixed) * d;
        rows.push([key + " cycle", [cycle + (cycle ? " + " : "") + (fixed || "0") + " × " + d + " = " + n], ["brass"]]);
        show("COMBINE", "The repeating block uses denominator " + d + ".", () => ({ rows }));
        d *= 10n ** BigInt(fixed.length);
        n += BigInt(whole) * d;
        rows.push([key, [n + " / " + d], ["teal"]]);
        show("FRACTION", "Shift by " + fixed.length + " decimal places and add " + whole + ".", () => ({ rows }));
        return [n, d];
    }
    const [a, b] = convert(s, "s"), [c, d] = convert(t, "t");
    const equal = a * d === b * c;
    rows.push(["Products", [String(a * d), String(b * c)], ["emerald", equal ? "emerald" : "crimson"]]);
    return show("COMPLETE", equal ? "Equal cross-products · true" : "Different cross-products · false", () => ({ rows }), equal);
}

export default {
    id: 972, title, stageOnly: true,
    subtitle: "Convert each decimal to a fraction and compare cross-products.",
    fields: [
        {"key":"s","type":"text","label":"First decimal","placeholder":"0.(52)"},
        {"key":"t","type":"text","label":"Second decimal","placeholder":"0.5(25)"}
    ],
    presets: [
        {"name":"Shifted cycle","input":{"s":"0.(52)","t":"0.5(25)"}},
        {"name":"Carry","input":{"s":"0.(9)","t":"1."}},
        {"name":"Leading zero","input":{"s":"2.0(3)","t":"2.(03)"}}
    ],
    randomInput() {
        const a = roll(10), b = roll(10);
        return { s: "0.(" + a + b + ")", t: "0." + a + "(" + b + (roll(2) ? a : (a + 1) % 10) + ")" };
    },
    code: `class Solution {
    int parse(string& s, int start, int len)
    {
        int val = 0;

        for (int i = 0; i < len; ++i)
            val = val * 10 + s[start + i] - '0';

        return val;
    }
\x20\x20\x20\x20
    pair<long long, long long> conv(string& s)
    {
        int i1 = -1;
        int i2 = size(s);
        int len = size(s);

        for (int i = 0; i < len; ++i)
        {
            if (s[i] == '.')
                i1 = i;
            else if (s[i] == '(')
            {
                i2 = i;
                break;
            }
        }

        int len1 = i1 == -1 ? len : i1;
        int len2 = i1 == -1 ? 0 : i2 - i1 - 1;
        int len3 = i2 == len ? 0 : len - i2 - 2;

        int integer = parse(s, 0, len1);
        int non_repeating = parse(s, i1 + 1, len2);
        int repeating = parse(s, i2 + 1, len3);

        long long d = 1;

        if (len3 > 0)
            d = pow(10, len3) - 1;

        long long n = repeating + non_repeating * d;
        d *= pow(10, len2);
        n += integer * d;

        return {n, d};
    }
public:
    bool isRationalEqual(string s, string t) {
        auto [n1, d1] = conv(s);
        auto [n2, d2] = conv(t);

        return n1 * d2 == d1 * n2;
    }
};`.split("\n"),
    trace
};
