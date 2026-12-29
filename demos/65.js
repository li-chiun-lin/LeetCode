import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ s, i, expIdx, phase, flags, result, visited }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(75, 794 / s.length);
    const x = j => 460 + (j - (s.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 152);
    for (let j = 0; j < s.length; ++j) {
        const tone = j === i ? "brass" : j === expIdx ? "crimson" : expIdx < 0 || j < expIdx ? "teal" : "indigo";
        tile(x(j), 130, dx - 4, 43, s[j] === " " ? "␣" : s[j], tone);
        label(x(j), 178, j, dx, P.textMuted, 12);
        if (j === i) pill(x(j), 84, 42, "i");
    }
    const phases = ["Find e/E", "Decimal", "Integer", "Exponent", "Return"];
    phases.forEach((v, j) => {
        const cx = 116 + j * 172;
        const tone = phase !== j ? (visited.includes(j) ? "indigo" : "neutral") : result === false ? "crimson" : result === true ? "emerald" : "brass";
        tile(cx, 257, 138, 42, v, tone, 15);
        const next = visited[visited.indexOf(j) + 1];
        if (visited.includes(j) && next === j + 1) arc(cx + 73, 257, cx + 99, 257, 0, P.indigo);
        if (visited.includes(j) && next > j + 1) arc(cx, 234, 116 + next * 172, 234, -37, P.indigo);
    });
    metrics(327, [["expIdx", expIdx, "indigo"], ...flags.map(([name, val]) => [name, val ? "yes" : "no", val ? "teal" : "neutral"])]);
}

export default {
    stageOnly: true,
    id: 65,
    title: "65. Valid Number — Exponent Split & Grammar Checks",
    subtitle:
        "Splits `s` around a single `'e'`/`'E'` at `expIdx`, then validates the mantissa with `isDecimal` or `isInteger` and the exponent with `isInteger`.",
    presets: [
        { name: "Exponent Decimal", input: { s: "53.5e93" } },
        { name: "Leading Dot", input: { s: "-.1E+4" } },
        { name: "Trailing Dot", input: { s: "3." } },
        { name: "Decimal Exponent (Invalid)", input: { s: "99e2.5" } },
        { name: "Bare Dot (Invalid)", input: { s: "." } },
        { name: "Double Sign (Invalid)", input: { s: "--6" } },
    ],
    fields: [
        { key: "s", label: "s (string, 1 to 24 chars)", type: "text", placeholder: "53.5e93" },
    ],
    code: [
        "bool isNumber(char *s) {",
        "    int expIdx = -1, len = strlen(s);",
        "    for (int i = 0; i < len; ++i) {",
        "        if (s[i] == 'e' || s[i] == 'E') {",
        "            if (expIdx != -1) return false;",
        "            expIdx = i;",
        "        }",
        "    }",
        "    if (expIdx == 0 || expIdx == len - 1) return false;",
        "    if (expIdx == -1) return isDecimal(s) || isInteger(s);",
        "    char *expPart = s + expIdx + 1;",
        "    s[expIdx] = 0;",
        "    return (isDecimal(s) || isInteger(s)) && isInteger(expPart);",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        if (s.length < 1 || s.length > 24) {
            throw new Error("s must contain between 1 and 24 characters.");
        }
        const steps = [], visited = [], len = s.length;
        let expIdx = -1, dot = false, left = false, right = false;
        function emit(i, phase, title, note, result = null) {
            if (visited.at(-1) !== phase) visited.push(phase);
            const flags = [["dot", dot], ["left digit", left], ["right digit", right]];
            const vars = { i, expIdx, phase, dot, left, right, result: result ?? "pending" };
            steps.push(frame(title, note, vars, { height: 463, s, i, expIdx, phase, flags, result, visited: [...visited] },
                phase === 4 ? "RETURN" : "CHECK", result === null ? "brass" : result ? "emerald" : "crimson"));
        }
        function finish(result, note, i = -1) {
            emit(i, 4, `Return ${result}`, note, result);
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        emit(-1, 0, "Locate the exponent separator", "Allow at most one e or E. The base and exponent must both be nonempty.");
        for (let i = 0; i < len; ++i) {
            if (s[i] === "e" || s[i] === "E") {
                if (expIdx !== -1) return finish(false, "A second exponent separator is invalid.", i);
                expIdx = i;
                emit(i, 0, `Mark index ${i}`, "The teal part is the base. The blue part must be a signed or unsigned integer.");
            }
        }
        if (expIdx === 0 || expIdx === len - 1) return finish(false, "A separator at either end leaves a required part empty.", expIdx);
        const end = expIdx < 0 ? len : expIdx;
        function skipSign(i) {
            return s[i] === "+" || s[i] === "-" ? i + 1 : i;
        }
        function integer(start, stop, phase) {
            let i = skipSign(start);
            emit(start, phase, "Check integer digits", "Skip one optional sign and require at least one digit.");
            if (i === stop) return false;
            for (; i < stop; ++i) {
                if (s[i] < "0" || s[i] > "9") {
                    emit(i, phase, "Reject this integer", "Only digits may follow the optional sign.");
                    return false;
                }
                emit(i, phase, `Accept digit at ${i}`, "Continue until the end of this integer.");
            }
            return true;
        }
        function decimal() {
            for (let i = skipSign(0); i < end; ++i) {
                if (s[i] === ".") {
                    if (dot) {
                        emit(i, 1, "Second decimal point", "Decimal validation failed. Try the integer rule.");
                        return false;
                    }
                    dot = true;
                } else if (s[i] < "0" || s[i] > "9") {
                    emit(i, 1, "Invalid decimal character", "Try the integer rule for the base.");
                    return false;
                } else if (dot) right = true;
                else left = true;
                emit(i, 1, `Read base index ${i}`, "A decimal needs one dot and a digit on at least one side.");
            }
            return dot && (left || right);
        }
        if (!(decimal() || integer(0, end, 2))) return finish(false, "The base satisfies neither decimal nor integer syntax.");
        if (expIdx >= 0 && !integer(expIdx + 1, len, 3)) return finish(false, "The exponent must be an integer.");
        return finish(true, expIdx >= 0 ? "Both the base and integer exponent passed." : "The base is valid and no exponent is required.");
    },
};
