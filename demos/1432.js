import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1432. Max Difference You Can Get From Changing an Integer";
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
                const left = width === 420 ? 120 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ num }) {
    if (!Number.isSafeInteger(num) || num < 1 || num > 100000000) throw Error("Enter an integer from 1 to 100000000.");
    const show = playback();
    let min = Infinity, max = 0;
    for (let x = 0; x <= 9; ++x) {
        const values = [];
        for (let y = 0; y <= 9; ++y) {
            let n = num, value = 0, base = 1, digit = 0;
            while (n > 0) {
                digit = n % 10;
                value += (digit === x ? y : digit) * base;
                n = Math.floor(n / 10);
                base *= 10;
            }
            if (digit === x && y === 0) {
                values.push("skip");
                continue;
            }
            values.push(value);
            if (value > 0) {
                min = Math.min(min, value);
                max = Math.max(max, value);
            }
        }
        const digits = [...String(num)];
        show("REPLACE " + x, values[0] === "skip" ? "A leading zero is invalid." : "Replace every " + x + " with each digit in turn.", () => [
            ["Digits", digits, digits.map(d => +d === x ? "brass" : "neutral")],
            ["Trials", values.map((v, y) => y + " → " + v), values.map(v => v === max ? "emerald" : v === min ? "teal" : "neutral")],
            ["Min / max", [min, max], ["teal", "emerald"]]
        ]);
    }
    return show("COMPLETE", max + " − " + min + " = " + (max - min), () => [
        ["Original", [num]], ["Minimum", [min], ["teal"]], ["Maximum", [max], ["emerald"]],
        ["Gap", [max - min], ["emerald"]]
    ], max - min);
}

export default {
    id: 1432, title, stageOnly: true,
    subtitle: "Try all ten replacements for each digit. Reject a zero in the leading position.",
    fields: [
        {"key":"num","type":"number","label":"Positive integer","placeholder":"555"}
    ],
    presets: [
        {"name":"Repeated digit","input":{"num":555}},
        {"name":"Leading one","input":{"num":1101057}},
        {"name":"Single digit","input":{"num":9}}
    ],
    randomInput() {
        return { num: 1 + roll(99999) };
    },
    code: `class Solution {
public:
    int maxDiff(int num) {
        int maxValue = 0;
        int minValue = INT_MAX;

        // Try all possible digit replacements: replace digit x with digit y (0 to 9)
        for (int x = 0; x <= 9; ++x) {
            for (int y = 0; y <= 9; ++y) {
                int n = num;
                int newNum = 0;
                long long base = 1;
                int lastDigit = 0;

                // Reconstruct number by replacing each digit x with y
                while (n > 0) {
                    int currentDigit = n % 10;

                    // Save last digit processed (for leading digit check later)
                    lastDigit = currentDigit;

                    // Replace digit if it matches x
                    if (currentDigit == x)
                        newNum += y * base;
                    else
                        newNum += currentDigit * base;

                    n /= 10;
                    base *= 10;
                }

                // Skip invalid transformation: leading digit turned to 0
                if (lastDigit == x && y == 0)
                    continue;

                // Update max and min if valid number formed
                if (newNum > 0) {
                    maxValue = max(maxValue, newNum);
                    minValue = min(minValue, newNum);
                }
            }
        }

        return maxValue - minValue;
    }
};`.split("\n"),
    trace
};
