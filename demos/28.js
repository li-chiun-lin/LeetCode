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

function paint({ h, n, start, j, lps, build, bad, found }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(58, 748 / Math.max(1, h.length, start + n.length));
    const x = i => 508 + (i - (Math.max(h.length, start + n.length) - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, lps ? 261 : 188);
    label(84, 122, "text", 80, P.textMuted, 14);
    label(84, 206, "needle", 80, P.textMuted, 14);
    if (!h.length) label(508, 122, "∅", 40);
    if (!n.length) label(508, 206, "∅", 40);
    const tone = i => i < 0 || i >= n.length ? "neutral" : found ? "emerald" :
        i === j ? bad ? "crimson" : "brass" : i < j ? "teal" : "indigo";
    h.forEach((c, i) => {
        label(x(i), 84, i, dx, P.textMuted, 12);
        tile(x(i), 122, dx - 4, 39, c === " " ? "␣" : c, build ? "neutral" : tone(i - start));
    });
    n.forEach((c, i) => tile(x(start + i), 206, dx - 4, 39, c === " " ? "␣" : c, tone(i)));
    if (j >= 0 && j < n.length) {
        const at = x(start + j);
        if (build) pill(at, 164, 58, `i=${j}`);
        else arc(at, 184, at, 144, 0, bad ? P.crimsonBright : P.tealBright);
    }
    if (lps) {
        label(84, 278, "lps", 80, P.indigo);
        lps.forEach((v, i) => tile(x(start + i), 278, dx - 4, 34, v,
            i === (build ? j : j - 1) ? "brass" : "indigo", 16));
        if (bad && j > 1) arc(x(start + j - 1), 259, x(start + lps[j - 1]), 259, -44);
    }
    metrics(lps ? 362 : 289, [["alignment", start], [build ? "table index" : "needle index", j < 0 ? "–" : j, "brass"],
        ["pattern length", n.length, "indigo"]]);
}

function search(input, kmp) {
    const { haystack, needle } = validateStrStrInput(input);
    const h = [...haystack], n = [...needle], steps = [];
    let lps = null;
    function emit(title, note, start, j, badge, result = null) {
        const bad = badge === "MISMATCH" || badge === "FALLBACK";
        const found = result !== null && result >= 0;
        const build = badge === "BUILD LPS";
        const vars = build ? { i: j, lps: lps.join(", ") } :
            { start, hIdx: j < 0 ? h.length : start + j, nIdx: Math.max(0, j), ...(result === null ? {} : { result }) };
        steps.push(frame(title, note, vars, { height: lps ? 498 : 425, h, n, start, j, build, bad, found, lps: lps?.slice() },
            badge, found ? "emerald" : bad || result === -1 ? "crimson" : "brass"));
    }
    if (!n.length || n.length > h.length) {
        const result = n.length ? -1 : 0;
        emit(`Return ${result}`, n.length ? "The pattern is longer than the text." : "An empty pattern matches at zero.", 0, -1, "RETURN", result);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    }
    if (kmp) {
        lps = Array(n.length).fill(0);
        emit("Initialize the prefix table", "A single character has no nonempty proper prefix.", 0, 0, "BUILD LPS");
        for (let i = 1, prefix = 0; i < n.length;) {
            if (n[i] === n[prefix]) lps[i] = ++prefix;
            else if (prefix) {
                prefix = lps[prefix - 1];
                emit("Shorten the prefix", `Retry index ${i} with prefix length ${prefix}.`, 0, i, "BUILD LPS");
                continue;
            }
            emit(`Set lps[${i}] = ${prefix}`, "This many leading characters also form a suffix ending here.", 0, i++, "BUILD LPS");
        }
        let i = 0, j = 0;
        while (i < h.length) {
            const start = i - j;
            if (h[i] === n[j]) {
                ++i;
                if (++j === n.length) {
                    emit(`Return ${start}`, "The whole pattern matched. Release the prefix table.", start, j, "RETURN", start);
                    Object.assign(steps.at(-1), { result: start, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                emit(`Matched ${j} characters`, "Advance both indices. The arrow marks the next comparison.", start, j, "MATCH");
            } else if (j) {
                emit(`Keep text index ${i}`, `Use lps[${j - 1}] = ${lps[j - 1]} as the next pattern index.`, start, j, "FALLBACK");
                j = lps[j - 1];
            } else {
                emit("Advance in the text", "No prefix matched at this position.", i, j, "MISMATCH");
                ++i;
            }
        }
    } else {
        for (let start = 0; start <= h.length - n.length; ++start) {
            if (h[start] !== n[0]) {
                emit("Skip this start", "The first characters differ. Shift right one position.", start, 0, "MISMATCH");
                continue;
            }
            let offset = 1;
            while (offset < n.length) {
                if (h[start + offset] !== n[offset]) {
                    emit("Reject this window", "The red characters differ. Restart at the next text position.", start, offset, "MISMATCH");
                    break;
                }
                emit(`Match at offset ${offset}`, "Keep the start fixed and compare the next pair.", start, offset, "COMPARE");
                ++offset;
            }
            if (offset === n.length) {
                emit(`Return ${start}`, "Every character in this window matches.", start, offset, "RETURN", start);
                Object.assign(steps.at(-1), { result: start, computationComplete: true, playbackTruncated: false });
                return steps;
            }
        }
    }
    emit("Return −1", "No complete match remains.", h.length - n.length, -1, "RETURN", -1);
    Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
    return steps;
}

function validateStrStrInput(input) {
    const haystack = String(input?.haystack ?? "");
    const needle = String(input?.needle ?? "");
    if (haystack.length > 24) {
        throw new Error("haystack must be at most 24 characters.");
    }
    if (needle.length > 12) {
        throw new Error("needle must be at most 12 characters.");
    }
    return { haystack, needle };
}

const approach1 = {
    stageOnly: true,
    name: "Approach 1: Knuth-Morris-Pratt (KMP)",
    subtitle:
        "Builds the `lps` table for `needle`, then advances `hIdx` monotonically and falls back via `nIdx = lps[nIdx - 1]` on mismatches in $O(H + N)$ time.",
    code: [
        "if (needle[0] == '\\0') return 0;",
        "const int haystackLen = strlen(haystack), needleLen = strlen(needle);",
        "if (needleLen > haystackLen) return -1;",
        "int* lps = (int*)calloc(needleLen, sizeof(int));",
        "for (int i = 1, prefixLen = 0; i < needleLen; ) {",
        "    if (needle[i] == needle[prefixLen]) lps[i++] = ++prefixLen;",
        "    else if (prefixLen > 0) prefixLen = lps[prefixLen - 1];",
        "    else lps[i++] = 0;",
        "}",
        "int hIdx = 0, nIdx = 0;",
        "while (hIdx < haystackLen) {",
        "    if (haystack[hIdx] == needle[nIdx]) {",
        "        ++hIdx; ++nIdx;",
        "        if (nIdx == needleLen) { free(lps); return hIdx - needleLen; }",
        "    } else if (nIdx > 0) nIdx = lps[nIdx - 1];",
        "    else ++hIdx;",
        "}",
        "free(lps);",
        "return -1;",
    ],
    trace(input) {
        return search(input, true);
    },
};

const approach2 = {
    stageOnly: true,
    name: "Approach 2: Sliding-Window Brute Force",
    subtitle:
        "Slides `start` from `0` to `haystackLen - needleLen` and verifies `needle[offset]` character by character whenever `haystack[start] == needle[0]`.",
    code: [
        "int strStr(char * haystack, char * needle) {",
        "    if (needle[0] == '\\0') return 0;",
        "    const int haystackLen = strlen(haystack);",
        "    const int needleLen = strlen(needle);",
        "    if (needleLen > haystackLen) return -1;",
        "    for (int start = 0; start < haystackLen - needleLen + 1; ++start) {",
        "        if (haystack[start] == needle[0]) {",
        "            int offset = 1;",
        "            while (offset < needleLen) {",
        "                if (haystack[start + offset] != needle[offset]) break;",
        "                ++offset;",
        "            }",
        "            if (offset == needleLen) return start;",
        "        }",
        "    }",
        "    return -1;",
        "}",
    ],
    trace(input) {
        return search(input, false);
    },
};

export default {
    stageOnly: true,
    id: 28,
    title: "28. Find the Index of the First Occurrence in a String",
    presets: [
        { name: "Example 1", input: { haystack: "sadbutsad", needle: "sad" } },
        { name: "KMP Fallback", input: { haystack: "abxabcabcaby", needle: "abcaby" } },
        { name: "Backtrack Match", input: { haystack: "mississippi", needle: "issip" } },
        { name: "Example 2", input: { haystack: "leetcode", needle: "leeto" } },
    ],
    fields: [
        { key: "haystack", label: "haystack (up to 24 chars)", type: "text", placeholder: "abxabcabcaby" },
        { key: "needle", label: "needle (up to 12 chars)", type: "text", placeholder: "abcaby" },
    ],
    approaches: [approach1, approach2],
};
