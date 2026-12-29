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

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ s, p, trail, sIdx, pIdx, starNext, matchStart, pitch, result }, { svg, label, tile, pill, arc }) {
    const h = Math.max(302, 105 + pitch * p.length);
    const x = i => 356 + (i - s.length / 2) * pitch;
    const y = j => 130 + (h - 105 - pitch * p.length) / 2 + j * pitch;
    drawCard(svg, 32, 58, 648, h);
    drawCard(svg, 692, 58, 196, h);
    for (let i = 0; i <= s.length; ++i) {
        label(x(i), y(0) - 40, i === s.length ? "∅" : s[i] === " " ? "␣" : s[i], pitch - 3,
            i === sIdx ? P.brassBright : P.textMuted, 17);
    }
    for (let j = 0; j <= p.length; ++j) {
        label(x(0) - 42, y(j), j === p.length ? "∅" : p[j] === " " ? "␣" : p[j], 26,
            j === pIdx ? P.brassBright : P.textMuted, 17);
        for (let i = 0; i <= s.length; ++i) {
            const bookmark = starNext && j === starNext && i === matchStart;
            drawCard(svg, x(i) - 4, y(j) - 4, 8, 8, bookmark ? P.teal : P.borderStrong, 1, bookmark ? P.teal : P.cardInner, 4);
        }
    }
    trail.slice(1).forEach(([i, j, retry], k) => {
        const [a, b] = trail[k];
        arc(x(a), y(b), x(i), y(j), retry ? -13 : 0, retry ? P.crimsonBright : P.indigo);
    });
    const tone = result === null ? "brass" : result ? "emerald" : "crimson";
    tile(x(sIdx), y(pIdx), 24, 24, result === null ? "•" : result ? "✓" : "×", tone, 15);
    pill(790, 85, 154, "Cursor path", "indigo");
    const entries = [["text →", sIdx], ["pattern ↓", pIdx], ["starNext", starNext || "–"], ["matchStart", starNext ? matchStart : "–"]];
    entries.forEach(([name, v], k) => {
        const cy = 112 + (k + 0.5) * (h - 117) / 4;
        label(790, cy - 12, name, 168, P.textMuted, 13);
        label(790, cy + 10, v, 168, k < 2 ? P.brassBright : P.tealBright, 18);
    });
    label(790, 58 + h - 29, "Red = retry", 164, P.crimsonBright, 13);
}

export default {
    stageOnly: true,
    id: 44,
    title: "44. Wildcard Matching",
    subtitle:
        "Matches `s` and `p` greedily with `starNext` and `matchStart`, only backtracking to the most recent `'*'` on a mismatch.",
    presets: [
        { name: "Star All", input: { s: "aa", p: "*" } },
        { name: "Example (True)", input: { s: "adceb", p: "*a*b" } },
        { name: "Example (False)", input: { s: "acdcb", p: "a*c?b" } },
        { name: "Question Mark", input: { s: "cb", p: "?a" } },
    ],
    fields: [
        { key: "s", label: "s (up to 16 chars)", type: "text", placeholder: "adceb" },
        { key: "p", label: "p (pattern with '?' / '*', up to 16 chars)", type: "text", placeholder: "*a*b" },
    ],
    code: [
        "bool isMatch(string s, string p) {",
        "    int starNext = 0, matchStart = 0;",
        "    int sLen = s.size(), pLen = p.size(), sIdx = 0, pIdx = 0;",
        "    while (sIdx < sLen) {",
        "        if (p[pIdx] == '?' || p[pIdx] == s[sIdx]) {",
        "            ++sIdx; ++pIdx;",
        "            continue;",
        "        }",
        "        if (p[pIdx] == '*') {",
        "            starNext = ++pIdx;",
        "            matchStart = sIdx;",
        "            continue;",
        "        }",
        "        if (starNext) {",
        "            pIdx = starNext;",
        "            sIdx = ++matchStart;",
        "            continue;",
        "        }",
        "        return false;",
        "    }",
        "    while (pIdx < pLen && p[pIdx] == '*') ++pIdx;",
        "    return pIdx == pLen;",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const p = String(input?.p ?? "");
        if (s.length > 16 || p.length > 16) {
            throw new Error("s and p must each be at most 16 characters.");
        }

        const sLen = s.length;
        const pLen = p.length;
        const steps = [], trail = [];
        let sIdx = 0, pIdx = 0, starNext = 0, matchStart = 0;
        const pitch = Math.min(45, Math.floor(548 / Math.max(1, sLen)), Math.floor(424 / Math.max(1, pLen)));
        function emit(title, note, badge, result = null) {
            const prev = trail.at(-1);
            if (!prev || prev[0] !== sIdx || prev[1] !== pIdx) trail.push([sIdx, pIdx, badge === "RETRY"]);
            const height = 164 + Math.max(302, 105 + pitch * pLen);
            steps.push(frame(title, note, { sIdx, pIdx, starNext, matchStart, result: result ?? "pending" },
                { height, s, p, trail: trail.slice(), sIdx, pIdx, starNext, matchStart, pitch, result }, badge,
                result === true ? "emerald" : result === false || badge === "RETRY" ? "crimson" : "brass"));
        }
        emit("Start at the first pair", "Columns track text and rows track the pattern. ∅ marks the end of either string.", "START");
        while (sIdx < sLen) {
            if (p[pIdx] === "?" || p[pIdx] === s[sIdx]) {
                ++sIdx;
                ++pIdx;
                emit("Advance both cursors", "A literal match or a question mark consumes one text character.", "MATCH");
            } else if (p[pIdx] === "*") {
                starNext = ++pIdx;
                matchStart = sIdx;
                emit("Bookmark the star", "First try matching zero characters. Save where to resume in the pattern.", "STAR");
            } else if (starNext) {
                pIdx = starNext;
                sIdx = ++matchStart;
                emit("Give the star one more character", `Retry pattern index ${starNext} at text index ${matchStart}.`, "RETRY");
            } else {
                emit("Return false", "The characters differ and no earlier star can absorb the mismatch.", "RETURN", false);
                Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
                return steps;
            }
        }
        while (pIdx < pLen && p[pIdx] === "*") {
            ++pIdx;
            emit("Skip a trailing star", "This star can match the empty suffix.", "SKIP");
        }
        const matched = pIdx === pLen;
        emit(`Return ${matched}`, matched ? "Both cursors reached the end." : "The pattern still requires a character.", "RETURN", matched);
        Object.assign(steps.at(-1), { result: matched, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
