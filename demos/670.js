import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, svgEl, PALETTE } from "../site/atelier_svg.js";

const title = "670. Maximum Swap";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {digits, i, m, l, r}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    const gap = Math.min(86, (width - 56) / digits.length);
    const x = k => mid + (k - (digits.length - 1) / 2) * gap;
    if (l >= 0) {
        svg.appendChild(svgEl("path", {
            d: `M${x(l)} 179 Q${(x(l)+x(r))/2} 42 ${x(r)} 179`,
            stroke: PALETTE.teal, "stroke-width": 3, fill: "none"
        }));
    }
    digits.forEach((v, k) => {
        pill(x(k), 201, gap - 4, v, k === l || k === r ? "teal" : k === m ? "indigo" : "neutral", 42);
        if (k === i) drawArrowSegment(svg, [x(k),268], [x(k),227], PALETTE.brass);
    });
    pill(mid, 310, 310, done ? digits.join("") : "m_i = " + m + "   l = " + l + "   r = " + r, "indigo");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 670,
    title,
    subtitle: "Scan from the right and keep the rightmost maximum for each suffix.",
    stageOnly: true,
    fields: [
        {"key":"num","label":"Nonnegative integer","type":"number","placeholder":"2736"}
    ],
    presets: [
        {"name":"First gain","input":{"num":2736}},
        {"name":"Repeated maximum","input":{"num":1993}},
        {"name":"Already maximal","input":{"num":9973}},
        {"name":"Zero","input":{"num":0}}
    ],
    randomInput() {
        return {num: roll(100000000)};
    },
    code: `class Solution {
public:
    int maximumSwap(int num) {
        string number = to_string(num);
        int n = number.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        int m_i = n - 1;
        int l = -1;
        int r = -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = number.size() - 1; i >= 0; --i)
        {
            if (number[m_i] < number[i])
                m_i = i;
            else if (number[i] < number[m_i])
            {
                l = i;
                r = m_i;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (l == -1)
            return num;
\x20\x20\x20\x20\x20\x20\x20\x20
        swap(number[l], number[r]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return stoi(number);
    }
};`.split("\n"),
    trace({num}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        if (!Number.isInteger(num) || num < 0 || num > 2147483647) throw Error("Use a nonnegative 32-bit integer.");
        const digits = [...String(num)];
        let m = digits.length - 1, l = -1, r = -1;
        for (let i = m; i >= 0; --i) {
            let note = "Keep the rightmost maximum.";
            if (digits[m] < digits[i]) {
                m = i;
                note = "New suffix maximum at " + i;
            } else if (digits[i] < digits[m]) {
                l = i;
                r = m;
                note = "Move " + digits[m] + " to position " + i;
            }
            show("SCAN", note, {digits, i, m, l, r});
        }
        if (l !== -1) [digits[l], digits[r]] = [digits[r], digits[l]];
        const result = Number(digits.join(""));
        show("COMPLETE", l < 0 ? "No swap improves the number." : "Swap positions " + l + " and " + r, {digits, l, r});
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
