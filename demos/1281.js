import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1281. Subtract the Product and Sum of Digits of an Integer";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 392;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 100000) throw Error("Enter an integer from 1 to 100000.");
    const show = playback(), digits = [...String(n)];
    let product = 1, sum = 0;
    function frame(index, rest, prd, total, factor, addend) {
        return (pill, width) => {
            pill(112, 33, 178, "Remaining " + rest, "indigo", 28);
            const pitch = Math.min(76, (width - 66) / digits.length);
            digits.forEach((d, i) => pill(width / 2 + (i - (digits.length - 1) / 2) * pitch,
                111, pitch - 6, d, i === index ? "brass" : i > index ? "teal" : "neutral", 46));
            const d = digits[index];
            pill(width / 2, 177, width - 80, "Product · " + (d ? factor + " × " + d + " = " : "") + prd, "teal");
            pill(width / 2, 227, width - 80, "Sum · " + (d ? addend + " + " + d + " = " : "") + total, "indigo");
            pill(width / 2, 277, width - 80, prd + " − " + total + " = " + (prd - total), "emerald");
        };
    }
    let index = digits.length;
    show("START", "Start the product at 1 and the sum at 0.", frame(index, n, product, sum));
    while (n) {
        const digit = n % 10, oldProduct = product, oldSum = sum;
        n = Math.floor(n / 10);
        product *= digit;
        sum += digit;
        show("EXTRACT", "Take the last digit · " + digit, frame(--index, n, product, sum, oldProduct, oldSum));
    }
    return show("COMPLETE", "Product minus sum · " + (product - sum), frame(-1, n, product, sum), product - sum);
}

export default {
    id: 1281, title, stageOnly: true,
    subtitle: "Peel off the last digit and update both accumulators.",
    fields: [
        {"key":"n","type":"number","label":"Positive integer","placeholder":"234"}
    ],
    presets: [
        {"name":"Three digits","input":{"n":234}},
        {"name":"Zero factor","input":{"n":105}},
        {"name":"Single digit","input":{"n":7}}
    ],
    randomInput() {
        return { n: 1 + roll(100000) };
    },
    code: `class Solution {
public:
    int subtractProductAndSum(int n) {
        int prd = 1;
        int sum = 0;
        int d = 0;

        while (n)
        {
            d = n % 10;
            n /= 10;

            prd *= d;
            sum += d;
        }

        return prd - sum;
    }
};`.split("\n"),
    trace
};
