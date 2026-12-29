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

function paint({ n, term, source, output, runs, recursive, depth }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 856, 77);
    pill(122, 96, 145, recursive ? "Call stack" : "Terms", "indigo");
    for (let i = 0; i < n; ++i) {
        const k = recursive ? n - i : i + 1;
        const active = recursive ? i < depth : k <= term;
        tile(242 + i * 84, 96, 62, 41, k, k === term ? "brass" : active ? "teal" : "neutral");
    }
    if (source) {
        drawCard(svg, 32, 148, 856, 190);
        label(94, 191, "read", 90, P.textMuted, 14);
        label(94, 294, "say", 90, P.textMuted, 14);
        const stride = Math.min(151, 722 / runs.length);
        runs.forEach(([count, digit], i) => {
            const x = 510 + stride * (i - (runs.length - 1) / 2);
            tile(x, 191, stride - 10, 45, digit.repeat(count), "indigo");
            arc(x, 216, x, 269, 0, P.tealBright);
            tile(x - stride * 0.22, 294, stride * 0.41, 42, count, "brass");
            tile(x + stride * 0.22, 294, stride * 0.41, 42, digit, "teal");
        });
    }
    metrics(source ? 381 : 178, [["term", term, "indigo"], [recursive ? "depth" : "remaining passes", recursive ? depth : n - term, "brass"],
        ["output", output || "pending", "emerald"]]);
}

function sequence(input, recursive) {
    const n = validateN(input), steps = [];
    function emit(term, source, output, runs, title, note, badge) {
        const depth = n - term + 1;
        const vars = { n, term, source, result: output, ...(recursive ? { depth, allocBytes: source ? source.length * 2 + 1 : output ? 2 : 0 } : {}) };
        steps.push(frame(title, note, vars, { height: source ? 517 : 314, n, term, source, output, runs: runs.slice(), recursive, depth },
            badge, badge === "RETURN" ? "emerald" : "brass"));
    }
    function encode(source, term) {
        const runs = [];
        let digit = source[0], count = recursive ? 0 : 1, output = "";
        function flush(final) {
            runs.push([count, digit]);
            output += String(count) + digit;
            emit(term, source, output, runs, final && term === n ? `Return ${output}` : `Append ${count} followed by ${digit}`,
                !final ? "A digit change ends this run. Gold gives the count and teal gives the digit." :
                    recursive ? "Finish the last run, terminate the buffer and free the previous term." :
                        "Finish the last run and replace the current string.", final && term === n ? "RETURN" : "ENCODE");
        }
        for (let i = recursive ? 0 : 1; i < source.length; ++i) {
            if (source[i] === digit) ++count;
            else {
                flush(false);
                digit = source[i];
                count = 1;
            }
        }
        flush(true);
        return output;
    }
    function solve(k) {
        if (k === 1) {
            emit(1, "", "1", [], "Base case", "Allocate two bytes for 1 and its terminator.", n === 1 ? "RETURN" : "BASE");
            return "1";
        }
        emit(k, "", "", [], `Request term ${k - 1}`, "Wait for the previous string before allocating the output buffer.", "DESCEND");
        return encode(solve(k - 1), k);
    }
    let s = "1";
    if (recursive) s = solve(n);
    else {
        emit(1, "", s, [], "Start with 1", `Apply nextTerm ${n - 1} times.`, n === 1 ? "RETURN" : "START");
        for (let term = 2; term <= n; ++term) s = encode(s, term);
    }
    Object.assign(steps.at(-1), { result: s, computationComplete: true, playbackTruncated: false });
    return steps;
}

function validateN(input) {
    const n = input?.n;
    if (!Number.isInteger(n) || n < 1 || n > 8) {
        throw new Error("n must be an integer between 1 and 8.");
    }
    return n;
}

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Recursive Run-Length Encoding (C)",
    subtitle:
        "Recurses down to `n == 1` (`\"1\"`), allocates `strlen(prevStart) * 2 + 1`, encodes runs into `result`, and calls `free(prevStart)` with zero memory leaks.",
    code: [
        "char* countAndSay(int n) {",
        "    if (n == 1) {",
        "        char *result = malloc(2);",
        "        result[0] = '1'; result[1] = '\\0';",
        "        return result;",
        "    }",
        "    char *prevStart = countAndSay(n - 1);",
        "    const char *prev = prevStart;",
        "    char *result = malloc(strlen(prevStart) * 2 + 1);",
        "    char currentChar = *prev; int count = 0, idx = 0;",
        "    while (*prev) {",
        "        if (*prev == currentChar) count++;",
        "        else {",
        "            result[idx++] = count + '0'; result[idx++] = currentChar;",
        "            currentChar = *prev; count = 1;",
        "        }",
        "        prev++;",
        "    }",
        "    result[idx++] = count + '0'; result[idx++] = currentChar;",
        "    result[idx] = '\\0';",
        "    free(prevStart);",
        "    return result;",
        "}",
    ],
    trace(input) {
        return sequence(input, true);
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: Iterative Run-Length Encoding (C++)",
    subtitle:
        "Starts with `s = \"1\"` and iteratively applies `nextTerm(s)` `n - 1` times without recursion.",
    code: [
        "string nextTerm(const string& s) {",
        "    string result; char prevChar = s[0]; int count = 1;",
        "    for (int i = 1; i < s.size(); ++i) {",
        "        if (s[i] == prevChar) ++count;",
        "        else {",
        "            result += to_string(count); result.push_back(prevChar);",
        "            prevChar = s[i]; count = 1;",
        "        }",
        "    }",
        "    result += to_string(count); result.push_back(prevChar);",
        "    return result;",
        "}",
        "string countAndSay(int n) {",
        "    string s = \"1\";",
        "    while (--n) s = nextTerm(s);",
        "    return s;",
        "}",
    ],
    trace(input) {
        return sequence(input, false);
    },
};

export default {
    stageOnly: true,
    id: 38,
    title: "38. Count and Say",
    presets: [
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 5", input: { n: 5 } },
        { name: "n = 6", input: { n: 6 } },
        { name: "n = 1", input: { n: 1 } },
    ],
    fields: [
        { key: "n", label: "n (1 to 8)", type: "number", min: 1, max: 8, placeholder: "4" },
    ],
    approaches: [approach1, approach2],
};
