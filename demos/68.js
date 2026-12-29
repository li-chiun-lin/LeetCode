import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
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

function paint({ maxWidth, line, result, count, gaps, padding, done }, { svg, label, tile, pill, metrics }) {
    const dx = Math.min(54, 803 / maxWidth);
    const x = j => 460 + (j - (maxWidth - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 152);
    pill(143, 83, 181, `Width ${maxWidth}`, "indigo");
    label(644, 83, "Gold · gap      Blue · padding", 416, P.textMuted, 14);
    for (let j = 0; j < maxWidth; ++j) {
        const ch = line[j];
        const tone = !ch ? "neutral" : ch !== " " ? "teal" : j >= maxWidth - padding ? "indigo" : "brass";
        tile(x(j), 133, dx - 3, 41, ch === " " ? "·" : ch ?? "", tone, 17);
        label(x(j), 177, j + 1, dx, P.textMuted, 12);
    }
    metrics(254, [["words on line", count], ["gap widths", gaps.join(" ") || "–", "brass"], ["padding", padding, "indigo"]]);
    const recent = result.slice(-5);
    recent.forEach((text, k) => {
        const y = 319 + k * 35;
        label(84, y, `#${result.length - recent.length + k + 1}`, 78, P.textMuted, 13);
        drawCard(svg, 135, y - 15, 748, 30, P.border, 1, P.cardInner, 5);
        const stride = Math.min(23, 720 / maxWidth);
        for (let j = 0; j < maxWidth; ++j) {
            label(509 + (j - (maxWidth - 1) / 2) * stride, y, text[j] === " " ? "·" : text[j], stride - 1,
                text[j] === " " ? P.textSubtle : done ? P.emerald : P.text, 16);
        }
    });
}

function parseWords(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("words cannot be empty. Enter comma-separated words.");
    }
    const words = text.split(",").map((s) => s.trim()).filter(Boolean);
    if (words.length < 1 || words.length > 20) {
        throw new Error("words must contain between 1 and 20 words.");
    }
    return words;
}

export default {
    stageOnly: true,
    id: 68,
    title: "68. Text Justification — Greedy Line Packing",
    subtitle:
        "Packs `wordCount` words per line while `charsLen + words[i + wordCount].size() <= maxWidth - wordCount`, then spreads `baseSpaces` and `extraSpaces` from left to right.",
    presets: [
        {
            name: "Example 1 (width 16)",
            input: { words: "This,is,an,example,of,text,justification.", maxWidth: 16 },
        },
        {
            name: "Example 2 (width 16)",
            input: { words: "What,must,be,acknowledgment,shall,be", maxWidth: 16 },
        },
        {
            name: "Example 3 (width 20)",
            input: {
                words: "Science,is,what,we,understand,well,enough,to,explain,to,a,computer.",
                maxWidth: 20,
            },
        },
        { name: "Single Word", input: { words: "Hello", maxWidth: 10 } },
    ],
    fields: [
        {
            key: "words",
            label: "words (comma-separated)",
            type: "text",
            placeholder: "This,is,an,example,of,text,justification.",
        },
        {
            key: "maxWidth",
            label: "maxWidth (1 to 32)",
            type: "number",
            min: 1,
            max: 32,
            placeholder: "16",
        },
    ],
    code: [
        "vector<string> fullJustify(vector<string>& words, int maxWidth) {",
        "    vector<string> result;",
        "    int n = words.size(), wordCount = 0, charsLen = 0;",
        "    for (int i = 0; i < n; i += wordCount) {",
        "        charsLen = 0;",
        "        for (wordCount = 0; i + wordCount < n && charsLen + words[i + wordCount].size() <= maxWidth - wordCount; ++wordCount)",
        "            charsLen += words[i + wordCount].size();",
        "        string line = words[i];",
        "        if (wordCount > 1) {",
        "            int baseSpaces = (maxWidth - charsLen) / (wordCount - 1);",
        "            int extraSpaces = (maxWidth - charsLen) % (wordCount - 1);",
        "            for (int j = 0; j < wordCount - 1; ++j) {",
        "                line += (i + wordCount >= n) ? \" \" : string(baseSpaces + (j < extraSpaces), ' ');",
        "                line += words[i + j + 1];",
        "            }",
        "        }",
        "        line += string(maxWidth - line.size(), ' ');",
        "        result.push_back(line);",
        "    }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const words = parseWords(input?.words);
        const maxWidth = input?.maxWidth;

        if (!Number.isInteger(maxWidth) || maxWidth < 1 || maxWidth > 32) {
            throw new Error("maxWidth must be an integer between 1 and 32.");
        }
        const tooLong = words.find((w) => w.length > maxWidth);
        if (tooLong) {
            throw new Error(`Word "${tooLong}" has length ${tooLong.length}, exceeding maxWidth (${maxWidth}).`);
        }

        const n = words.length;
        const result = [];
        const steps = [];
        function emit(i, count, line, gaps, padding, title, note, badge) {
            const done = badge === "RETURN";
            const vars = { i, wordCount: count, line, gaps: gaps.join(", "), padding, result: JSON.stringify(result) };
            steps.push(frame(title, note, vars, { height: 394 + Math.min(5, result.length) * 35, maxWidth, count,
                line, gaps: [...gaps], padding, result: [...result], done }, badge, done ? "emerald" : "brass"));
        }
        let wordCount = 0, gaps = [], padding = 0;
        for (let i = 0; i < n; i += wordCount) {
            let charsLen = 0;
            for (wordCount = 0; i + wordCount < n && charsLen + words[i + wordCount].length <= maxWidth - wordCount; ++wordCount) {
                charsLen += words[i + wordCount].length;
            }
            const last = i + wordCount === n;
            const packed = words.slice(i, i + wordCount).join(" ");
            emit(i, wordCount, packed, Array(wordCount - 1).fill(1), 0, `Pack line ${result.length + 1}`,
                `Fit ${charsLen} letters with one space per gap. ${maxWidth - packed.length} columns remain.`, "PACK");
            let line = words[i];
            gaps = [];
            if (wordCount > 1) {
                const base = Math.floor((maxWidth - charsLen) / (wordCount - 1));
                const extra = (maxWidth - charsLen) % (wordCount - 1);
                for (let j = 0; j < wordCount - 1; ++j) {
                    const width = last ? 1 : base + Number(j < extra);
                    gaps.push(width);
                    line += " ".repeat(width) + words[i + j + 1];
                }
            }
            padding = maxWidth - line.length;
            line += " ".repeat(padding);
            result.push(line);
            emit(i, wordCount, line, gaps, padding, `Write line ${result.length}`, last || wordCount === 1 ?
                "Left-align this line and pad the right edge." : "Distribute spaces evenly. Give any extra spaces to the leftmost gaps.", "WRITE");
        }
        emit(n, wordCount, result.at(-1), gaps, padding, `Return ${result.length} justified line${result.length === 1 ? "" : "s"}`,
            `Each line spans ${maxWidth} columns. The preview shows up to five recent lines.`, "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
