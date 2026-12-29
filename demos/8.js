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
                const H = 397;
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

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

function paint({ chars, i, sign, value, reading, result, clamp }, { svg, label, tile, pill, metrics }) {
    drawCard(svg, 32, 56, 856, 105);
    const dx = Math.min(49, 826 / Math.max(1, chars.length));
    const origin = 460 - dx * chars.length / 2;
    if (!chars.length) label(460, 108, "∅", 100);
    chars.forEach((c, j) => {
        const x = origin + (j + 0.5) * dx;
        tile(x, 110, dx - 4, 38, c === " " ? "␣" : c, j === i ? "brass" : j < i ? "teal" : "neutral");
        label(x, 143, j, dx - 2, P.textMuted, 12);
        if (j === i) pill(x, 75, 34, "i");
    });
    const active = result != null ? 2 : reading ? 1 : 0;
    ["LEADING SPACES", "READING", clamp ? "CLAMP" : "STOP"].forEach((name, j) => {
        const x = 187 + j * 273;
        tile(x, 194, 202, 38, name, active === j ? (clamp ? "crimson" : "brass") : "neutral", 14);
        if (j < 2) drawArrowSegment(svg, [x + 108, 194], [x + 165, 194], P.indigo);
    });
    metrics(255, [["sign", sign], ["value", value], ["return", result ?? "…", clamp ? "crimson" : "brass"]]);
}

export default {
    stageOnly: true,
    id: 8,
    title: "8. String to Integer (atoi) — State-Machine Scan",
    subtitle:
        "Scans `s` left to right tracking `sign`, `reading`, and `value`, clamping early on 32-bit overflow (`INT_MAX` / `INT_MIN`).",
    presets: [
        { name: "Spaces & Sign", input: { s: "   -42" } },
        { name: "Trailing Words", input: { s: "4193 with words" } },
        { name: "Clamp INT_MIN", input: { s: "-91283472332" } },
        { name: "Invalid Prefix", input: { s: "words and 987" } },
    ],
    fields: [{ key: "s", label: "s (string)", type: "text", placeholder: "   -42" }],
    code: [
        "int len = strlen(s), sign = 1, value = 0; bool reading = false;",
        "for (int i = 0; i < len; ++i) {",
        "    if (s[i] >= '0' && s[i] <= '9') {",
        "        if (value > (INT_MAX - (s[i] - '0')) / 10)",
        "            return sign == 1 ? INT_MAX : INT_MIN;",
        "        value = (value * 10) + (s[i] - '0');",
        "        reading = true;",
        "    } else if (s[i] == '-') {",
        "        if (reading) return value * sign;",
        "        sign = -1; reading = true;",
        "    } else if (s[i] == '+') {",
        "        if (reading) return value * sign;",
        "        reading = true;",
        "    } else if (s[i] == ' ') {",
        "        if (reading) return value * sign;",
        "    } else return value * sign;",
        "}",
        "return value * sign;",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 30) {
            throw new Error("Please enter at most 30 characters for s.");
        }

        const steps = [];
        const chars = [...s.split("\0")[0]];
        let sign = 1, value = 0, reading = false;
        function emit(i, title, note, result, clamp = false) {
            const vars = { i, sign, value, reading: String(reading), ...(result == null ? {} : { result }) };
            steps.push(frame(title, note, vars, { ...vars, reading, chars, clamp },
                clamp ? "CLAMP" : result == null ? "SCAN" : "RETURN", clamp ? "crimson" : result == null ? "brass" : "emerald"));
            if (result != null) Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        }
        emit(-1, "Start before the first character", "Ignore leading spaces. A sign or a digit starts the reading phase.");
        for (let i = 0; i < chars.length; ++i) {
            const ch = chars[i];
            if (ch >= "0" && ch <= "9") {
                const d = Number(ch), limit = Math.floor((INT_MAX - d) / 10);
                if (value > limit) {
                    const bound = sign === 1 ? INT_MAX : INT_MIN;
                    emit(i, "Clamp to " + bound, value + " exceeds the safe threshold " + limit + " for appending " + d + ".", bound, true);
                    return steps;
                }
                const old = value;
                value = value * 10 + d;
                reading = true;
                emit(i, "Read digit " + d, old + " × 10 + " + d + " = " + value + ". Apply the sign only when returning.");
            } else if (!reading && (ch === "-" || ch === "+")) {
                if (ch === "-") sign = -1;
                reading = true;
                emit(i, "Accept the sign", "Set sign to " + sign + ". A second sign or space now ends the scan.");
            } else if (ch === " " && !reading) {
                emit(i, "Skip leading space", "No digit or sign has been read yet.");
            } else {
                emit(i, "Stop at index " + i, "This character cannot continue the number. Return " + sign * value + ".", sign * value);
                return steps;
            }
        }
        emit(chars.length, "Return " + sign * value, "End of input. Multiply the accumulated magnitude by the sign.", sign * value);
        return steps;
    },
};
