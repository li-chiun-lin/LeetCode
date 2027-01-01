import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({e, i, coef, total, side, token}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 439, note);
    drawAtelierHeader(svg, {width: w, title: "640. Solve the Equation", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Term balance", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 7 : 14);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    row(96, "Input", [...e], i);
    pill(mid, 152, w-56, (side === 1 ? "Left · " : "Right · ") + token, "teal");
    const arm = mid * .48;
    svg.appendChild(svgEl("path", {
        d: "M"+(mid-arm)+" 242 v-38 h"+(arm*2)+" v38 M"+mid+" 204 l-26 93 h52 Z",
        stroke: TONES.brass.border, "stroke-width": 3, fill:"none"
    }));
    pill(mid-arm, 258, arm*1.35, coef + "x", "brass");
    pill(mid+arm, 258, arm*1.35, -total, "teal");
    pill(mid, 349, w - 50, "coef " + coef + "   ·   total " + total, "indigo");
    pill(mid, 403, w - 36, note, "emerald", 16);
    return svg;
}

function solve({equation: e}, byCharacter) {
    const {show, finish} = playback();
    let coef = 0, total = 0, side = 1, i = 0, token = "Start";
    const snap = () => ({e, i, coef, total, side, token});
    if (!byCharacter) {
        while (i < e.length) {
            let sign = 1;
            if (e[i] === "=") {
                side = -1;
                ++i;
            }
            const start = i;
            if (e[i] === "-") {
                sign = -1;
                ++i;
            } else if (e[i] === "+") ++i;
            if (/\d/.test(e[i])) {
                let val = 0;
                while (i < e.length && /\d/.test(e[i])) val = 10*val + Number(e[i++]);
                if (e[i] === "x") {
                    coef += side * sign * val;
                    ++i;
                } else total += side * sign * val;
            } else if (e[i] === "x") {
                coef += side * sign;
                ++i;
            } else return finish("", "Expected a term.", snap);
            token = e.slice(start, i);
            show("TERM", "Collect " + token + " with side multiplier " + side + ".", () => ({...snap(), i:i-1}));
        }
    } else {
        let val = 0, sign = 1, hasValue = false;
        for (; i < e.length; ++i) {
            const ch = e[i];
            if (/\d/.test(ch)) {
                val = val*10 + Number(ch);
                hasValue = true;
            } else if (ch === "x") {
                if (hasValue) {
                    coef += side * sign * val;
                    val = 0;
                    hasValue = false;
                    sign = 1;
                } else coef += side * sign;
            } else {
                total += side * sign * val;
                val = 0;
                hasValue = false;
                sign = ch === "-" ? -1 : 1;
                if (ch === "=") side = -1;
            }
            token = "sign " + sign + " · pending " + (hasValue ? val : "—");
            show("READ", "Read " + ch + " · balance shows collected terms.", snap);
        }
        total += side * sign * val;
    }
    token = "All terms collected";
    const answer = coef === 0 ? (total ? "No solution" : "Infinite solutions")
        : "x=" + Math.trunc(total / -coef);
    return finish(answer, answer, snap);
}

export default {
    id: 640,
    title: "640. Solve the Equation",
    subtitle: "Collect variable and constant terms with opposite signs on the two sides.",
    stageOnly: true,
    fields: [
        {"key":"equation","type":"text","label":"Equation in x","placeholder":"x+5-3+x=6+x-2"}
    ],
    presets: [
        {"name":"Both sides","input":{"equation":"x+5-3+x=6+x-2"}},
        {"name":"Identity","input":{"equation":"x=x"}},
        {"name":"Contradiction","input":{"equation":"x=x+2"}},
        {"name":"Zero coefficient","input":{"equation":"0x-12=3x"}}
    ],
    randomInput() {
        const a = 1 + roll(7), b = roll(15), x = roll(17)-8;
        return {equation: a + "x+" + b + "=" + (a*x+b)};
    },
        approaches: [{
        name: "Term scanner",
        subtitle: "Read a sign, any digits and an optional x as one term.",
        code: `class Solution {
public:
    string solveEquation(string e) {
        int n = e.size();
        int total = 0;
        int coef = 0;
        int side = 1;
        int i = 0;

        while (i < n)
        {
            int sign = 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (e[i] == '=')
            {
                side = -1;
                ++ i;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (e[i] == '-')
            {
                sign = -1;
                ++ i;
            }
            else if (e[i] == '+')
            {
                sign = 1;
                ++ i;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (isdigit(e[i]))
            {
                int val = 0;

                while (i < n && isdigit(e[i]))
                {
                    val = val * 10 + e[i] - '0';
                    ++ i;
                }

                if (i < n && e[i] == 'x')
                {
                    coef += side * sign * val;
                    ++ i;
                }
                else
                {
                    total += side * sign * val;
                    //++ i;
                }
            }
            else if (e[i] == 'x')
            {
                coef += side * sign;
                ++ i;
            }
            else
            {
                cout << "something's wrong at idx " << i << "\\n";
                return "";
            }
        }

        if (coef == 0)
            return total ? "No solution" : "Infinite solutions";

        cout << total << " / " << coef << "\\n";

        return "x=" + to_string(total / (-coef));
    }
};`.split("\n"),
        trace(input) { return solve(input, false); }
    }, {
        name: "Character scan",
        subtitle: "Carry a pending value and distinguish an explicit zero from an implicit one.",
        code: `class Solution {
public:
    string solveEquation(string e) {
        int n = e.size();
        int total = 0;          // the total sum of digit terms.
        int coef = 0;           // the coefficient of x
        int side = 1;           // 1: right side of '=', -1: left side of '='
        int val = 0;            // the value of each term
        int sign = 1;           // the sign of each term
        bool has_val = false;   // to indicate the difference between '0x' and 'x'

        for (int i = 0; i < n; ++i)
        {
            if (isdigit(e[i]))
            {
                val = val * 10 + e[i] - '0';
                has_val = true;
            }
            else if (e[i] == 'x')
            {
                if (has_val)
                {
                    coef += side * sign * val;
                    val = 0;
                    has_val = false;
                    sign = 1;
                }
                // when there are a single 'x'
                else
                {
                    coef += side * sign;
                }
            }
            else
            {
                // consum the value of the term before this sign
                total += side * sign * val;
                val = 0;
                has_val = false;
                sign = 1;

                if (e[i] == '=')
                    side = -1;
                else if (e[i] == '-')
                    sign = -1;
                else if (e[i] == '+')
                    sign = 1;
            }
        }

        // consume the remaining value
        total += side * sign * val;

        if (coef == 0)
            return total ? "No solution" : "Infinite solutions";

        return "x=" + to_string(total / (-coef));
    }
};`.split("\n"),
        trace(input) { return solve(input, true); }
    }]
};
