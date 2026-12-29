import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowSegment, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = 385;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ x, reversed, remaining, result }, { svg, label, tile, pill, arc, metrics }) {
    const source = [...String(x)], mirror = [...String(reversed)];
    const dx = Math.min(66, 708 / source.length);
    drawCard(svg, 32, 57, 856, 141);
    pill(105, 86, 108, "original", "indigo");
    pill(105, 168, 108, "reversed", "teal");
    source.forEach((d, i) => {
        const cx = 167 + dx * (i + 0.5);
        const tone = result == null ? "indigo" : d === mirror[i] ? "emerald" : "crimson";
        tile(cx, 86, dx - 6, 38, d, tone);
        if (i < mirror.length) {
            tile(cx, 168, dx - 6, 38, mirror[i], result == null ? "teal" : tone);
            drawArrowSegment(svg, [cx, 108], [cx, 146], TONES[tone].border);
        }
    });
    metrics(242, [["remaining", remaining], ["long accumulator", reversed, "brass"], ["equal?", result ?? "…", result === "false" ? "crimson" : "emerald"]]);
}

export default {
    stageOnly: true,
    id: 9,
    title: "9. Palindrome Number — Full Digit Reversal",
    subtitle:
        "Rejects negatives (`x < 0`), builds `reversed` digit by digit from `remaining`, and checks `reversed == x`.",
    presets: [
        { name: "Palindrome", input: { x: 121 } },
        { name: "Negative", input: { x: -121 } },
        { name: "Not Palindrome", input: { x: 10 } },
        { name: "Even Palindrome", input: { x: 1221 } },
    ],
    fields: [{ key: "x", label: "x (integer)", type: "number", placeholder: "121" }],
    code: [
        "long reversed = 0;",
        "int remaining = x;",
        "if (x < 0) return false;",
        "while (remaining) {",
        "    reversed *= 10;",
        "    reversed += remaining % 10;",
        "    remaining /= 10;",
        "}",
        "return reversed == x;",
    ],
    trace(input) {
        const x = input?.x;
        if (!Number.isInteger(x) || !Number.isSafeInteger(x)) {
            throw new Error("x must be a valid integer.");
        }
        const steps = [];
        let remaining = x, reversed = 0n;
        function emit(title, note, result) {
            const state = { x, remaining, reversed: String(reversed), ...(result == null ? {} : { result: String(result) }) };
            steps.push(frame(title, note, state, state, result == null ? "REVERSING" : "COMPARE", result == null ? "brass" : result ? "emerald" : "crimson"));
            if (result != null) Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        }
        emit("Keep the original", "Peel digits from a separate copy so the original is available for comparison.");
        if (x < 0) {
            emit("Return false", "The leading minus sign cannot be mirrored.", false);
            return steps;
        }
        while (remaining) {
            const d = remaining % 10;
            reversed = reversed * 10n + BigInt(d);
            remaining = Math.trunc(remaining / 10);
            emit("Extract " + d, "Append the units digit to the long accumulator and divide the remainder by ten.");
        }
        const equal = reversed === BigInt(x);
        emit("Return " + equal, reversed + (equal ? " = " : " ≠ ") + x, equal);
        return steps;
    },
};
