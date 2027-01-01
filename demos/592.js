import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "592 · Fractions" : "592. Fraction Addition and Subtraction",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get full() { return steps.length >= 100; } };
}

export default {
    id: 592,
    title: "592. Fraction Addition and Subtraction",
    subtitle: "Cross-multiply signed terms and divide both parts of the sum by their greatest common divisor.",
    stageOnly: true,
    fields: [
        {"key":"expression","type":"text","label":"Signed fractions","placeholder":"1/3-1/2"}
    ],
    presets: [
        {"name":"Negative","input":{"expression":"1/3-1/2"}},
        {"name":"Cancellation","input":{"expression":"-1/2+1/2"}},
        {"name":"Whole","input":{"expression":"5/3+1/3"}},
        {"name":"Mixed","input":{"expression":"-1/2+1/2+1/3"}}
    ],
    randomInput() {
        return { expression: Array.from({ length: 2 + roll(6) }, (_, i) =>
            (roll(2) ? "-" : i ? "+" : "") + [1, 2, 4, 8][roll(4)] + "/" + [7, 5, 3][roll(3)]
        ).join("") };
    },
    code: `class Solution {
public:
    string fractionAddition(string expression) {
        istringstream ss(expression);
        int A = 0;
        int B = 1;
        int a = 0;
        int b = 1;
        char slash;
        int g = 1;

        while (ss >> a >> slash >> b)
        {
            A = A * b + a * B;
            B *= b;
            g = abs(gcd(A, B));
            A /= g;
            B /= g;
        }

        return to_string(A) + '/' + to_string(B);
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const { expression } = input;
        if (!/^[+-]?\d+\/[1-9]\d*(?:[+-]\d+\/[1-9]\d*)*$/.test(expression))
            throw Error("Enter signed fractions such as 1/3-1/2.");
        const gcd = (x, y) => y ? gcd(y, x % y) : Math.abs(x);
        let A = 0, B = 1;
        function scene(rows) {
            return ({ mid, width, pill, shape }) => {
                const units = Math.max(1, ...rows.map(([, a, b]) => Math.ceil(Math.abs(a / b))));
                const scale = (width - 88) / (2 * units);
                rows.forEach(([label, a, b, tone], i) => {
                    const y = 99 + i * 92;
                    pill(mid, y, 242, label + "   " + a + "/" + b, tone);
                    const length = scale * Math.abs(a / b);
                    shape("rect", { x: 44, y: y + 26, width: width - 88, height: 22, fill: PALETTE.cardInner });
                    shape("rect", { x: mid - (a < 0 ? length : 0), y: y + 26, width: length, height: 22, fill: TONES[tone].border });
                    const parts = scale / b >= 6 ? b : 1;
                    for (let k = -units * parts; k <= units * parts; k++) {
                        const x = mid + k * scale / parts;
                        shape("line", { x1: x, x2: x, y1: y + 23, y2: y + 51,
                            stroke: !k ? PALETTE.text : k % parts ? PALETTE.border : PALETTE.textSubtle });
                    }
                });
            };
        }
        const total = () => ["Sum", A, B, "emerald"];
        player.show("START", "Zero is the center of each strip.", scene([total()]));
        let rows;
        for (const [, top, bottom] of expression.matchAll(/([+-]?\d+)\/(\d+)/g)) {
            const a = Number(top), b = Number(bottom);
            const terms = [total(), ["Add", a, b, "brass"]];
            A = A * b + a * B;
            B *= b;
            player.show("COMBINE", "Use A × b + a × B over B × b.", scene([...terms, ["Raw", A, B, "indigo"]]));
            const g = gcd(A, B);
            A /= g;
            B /= g;
            rows = [...terms, total()];
            player.show("REDUCE", "Divide numerator and denominator by " + g + ".", scene(rows));
        }
        const result = A + "/" + B;
        return player.finish(result, "Return " + result + " in lowest terms.", scene(rows));
    }
};
