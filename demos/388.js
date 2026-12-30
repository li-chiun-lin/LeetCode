/**
 * Interactive atelier SVG visualization for LeetCode #388: Longest Absolute File Path.
 * Grounded strictly in `0/388. Longest Absolute File Path.md`:
 *   - string token; int depth = 0; vector<int> dirLen(input.size() + 1);
 *   - bool isFile = false; int maxLen = 0; input += '\n';
 *   - '\t' -> ++depth; '.' -> isFile = true;
 *   - '\n': if isFile -> pathLen = token.size() + sum(dirLen[0..depth-1]), maxLen = max(maxLen, pathLen)
 *           else -> dirLen[depth] = token.size() + 1;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function decodeEscapes(raw) {
    return String(raw ?? "")
        .replace(/\\n/g, "\n")
        .replace(/\\t/g, "\t");
}

function renderFilePathSvg(snap) {
    const {
        entries,
        activeIdx,
        activeDepth,
        activeToken,
        activeIsFile,
        formulaText,
        dirLen,
        dirNames,
        maxDepthSeen,
        maxLen,
        bestPath,
        bestEntryIndices,
        usedDepths,
        writtenDepth,
        badgeText,
        badgeTone,
        badgeIcon,
        complete,
    } = snap;

    const parserY = 58;
    const parserH = 104;

    const maxTreeRows = Math.min(10, Math.max(4, entries.length));
    const maxLenRows = Math.min(8, Math.max(4, maxDepthSeen + 1));
    const rowH = 26;
    const midY = parserY + parserH + 12;
    const midH = Math.max(176, 52 + Math.max(maxTreeRows, maxLenRows) * rowH);
    const retY = midY + midH + 12;
    const totalH = retY + 70 + 22;

    const svg = createAtelierCanvas(920, totalH, `Longest Absolute File Path state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "388. Longest Absolute File Path",
        subtitle: `|  ${entries.length} entries  |  Depth-length table`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Top Card: Active Entry Parser
    const toneObj = TONES[badgeTone] || TONES.brass;
    drawCard(svg, 32, parserY, 856, parserH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: parserY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE LINE PARSER")
    );

    if (activeIdx !== null) {
        let px = 52;
        const py = parserY + 52;
        // Tab chips showing depth
        const tabsToShow = Math.min(activeDepth, 5);
        for (let t = 0; t < tabsToShow; t += 1) {
            drawPill(svg, px + 18, py, 36, 24, "\\t", {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.5,
            });
            px += 42;
        }
        if (activeDepth > 5) {
            drawPill(svg, px + 22, py, 44, 24, `+${activeDepth - 5}`, {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10,
            });
            px += 50;
        }
        drawPill(svg, px + 38, py, 76, 24, `depth=${activeDepth}`, {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.2,
        });
        px += 86;

        const tokW = Math.max(90, Math.min(280, Math.ceil(estTextWidth(activeToken, 13, true) + 28)));
        drawPill(svg, px + tokW / 2, py, tokW, 28, activeToken, {
            fill: toneObj.fill, border: toneObj.border, fg: toneObj.fg, fontFamily: FONT_MONO, fontSize: 13,
        });
        px += tokW + 12;

        drawPill(svg, px + 36, py, 72, 24, activeIsFile ? "FILE" : "DIR", {
            fill: activeIsFile ? PALETTE.emeraldBg : PALETTE.tealBg,
            border: activeIsFile ? PALETTE.emerald : PALETTE.teal,
            fg: activeIsFile ? PALETTE.emerald : PALETTE.tealBright,
            fontFamily: FONT_UI,
            fontSize: 10,
        });
    } else {
        svg.appendChild(
            svgEl("text", { x: 52, y: parserY + 52, fill: complete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, complete ? "Sentinel '\\n' processed — scan complete." : "Ready to scan entries separated by '\\n'.")
        );
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: parserY + 84, fill: activeIsFile ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(formulaText, 816, 11.8, 9, true), "dominant-baseline": "central" }, formulaText)
    );

    // 2. Middle Left Card: Filesystem Tree View
    drawCard(svg, 32, midY, 514, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FILESYSTEM HIERARCHY")
    );

    let winStart = 0;
    let winEnd = entries.length;
    if (entries.length > 10) {
        const anchor = activeIdx ?? entries.length - 1;
        winStart = Math.max(0, Math.min(entries.length - 10, anchor - 5));
        winEnd = winStart + 10;
    }

    for (let k = winStart; k < winEnd; k += 1) {
        const entry = entries[k];
        const y = midY + 46 + (k - winStart) * rowH;
        const indentX = 54 + Math.min(entry.depth, 6) * 24;
        const isCurrent = activeIdx === k;
        const isBest = bestEntryIndices.has(k);
        const isParsed = activeIdx === null ? complete : k <= activeIdx;

        // Branch lines
        if (entry.depth > 0) {
            svg.appendChild(
                svgEl("path", {
                    d: `M ${indentX - 14} ${y - 10} L ${indentX - 14} ${y} L ${indentX - 4} ${y}`,
                    fill: "none",
                    stroke: isBest ? PALETTE.emerald : isCurrent ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": isBest || isCurrent ? 1.6 : 1.1,
                })
            );
        }

        const pillColor = isBest
            ? PALETTE.emerald
            : isCurrent
              ? toneObj.border
              : isParsed
                ? entry.isFile ? PALETTE.indigo : PALETTE.teal
                : PALETTE.border;
        const textColor = isBest
            ? PALETTE.emerald
            : isCurrent
              ? toneObj.fg
              : isParsed
                ? PALETTE.text
                : PALETTE.textSubtle;

        // Mini node dot/badge
        if (entry.isFile) {
            svg.appendChild(svgEl("rect", { x: indentX, y: y - 5, width: 10, height: 10, rx: 2, fill: isBest ? PALETTE.emeraldBg : PALETTE.cardInner, stroke: pillColor, "stroke-width": 1.3 }));
        } else {
            svg.appendChild(svgEl("circle", { cx: indentX + 5, cy: y, r: 4.5, fill: isBest ? PALETTE.emeraldBg : PALETTE.tealBg, stroke: pillColor, "stroke-width": 1.3 }));
        }

        const label = entry.isFile ? entry.token : `${entry.token}/`;
        const maxLblW = 532 - (indentX + 18) - 52;
        svg.appendChild(
            svgEl("text", { x: indentX + 16, y, fill: textColor, "font-family": FONT_MONO, "font-size": fitFontSize(label, Math.max(60, maxLblW), 11.8, 8.8, true), "font-weight": isCurrent || isBest ? 700 : 500, "dominant-baseline": "central" }, label)
        );
        svg.appendChild(
            svgEl("text", { x: 528, y, fill: isBest ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, entry.isFile ? `${entry.token.length}` : `+${entry.token.length + 1}`)
        );
    }

    // 3. Middle Right Card: dirLen[depth] Table
    drawCard(svg, 560, midY, 328, midH);
    svg.appendChild(
        svgEl("text", { x: 580, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "dirLen[depth]")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "len + '/'")
    );

    const showDepths = Math.min(8, Math.max(4, maxDepthSeen + 1));
    for (let d = 0; d < showDepths; d += 1) {
        const y = midY + 46 + d * rowH;
        const val = dirLen[d];
        const dName = dirNames[d];
        const isWritten = writtenDepth === d;
        const isUsed = usedDepths.has(d);

        const fill = isWritten ? PALETTE.tealBg : isUsed ? PALETTE.brassBg : PALETTE.cardInner;
        const border = isWritten ? PALETTE.teal : isUsed ? PALETTE.brass : PALETTE.border;
        const fg = isWritten ? PALETTE.tealBright : isUsed ? PALETTE.brassBright : val !== undefined ? PALETTE.text : PALETTE.textSubtle;

        drawCard(svg, 578, y - 11, 292, 22, border, isWritten || isUsed ? 1.5 : 1, fill, 6);
        svg.appendChild(svgEl("text", { x: 590, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `[${d}]`));
        svg.appendChild(svgEl("text", { x: 632, y, fill: fg, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, val !== undefined ? String(val) : "--"));
        if (dName) {
            svg.appendChild(
                svgEl("text", { x: 856, y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(`${dName}/`, 160, 10.5, 8.2, true), "text-anchor": "end", "dominant-baseline": "central" }, `${dName}/`)
            );
        }
    }

    // 4. Bottom Card: Best Absolute Path
    const retCy = retY + 35;
    drawCard(svg, 32, retY, 856, 70, maxLen > 0 ? PALETTE.emerald : PALETTE.border, maxLen > 0 ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MAX LEN")
    );
    drawPill(svg, 166, retCy, 92, 34, String(maxLen), {
        fill: maxLen > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: maxLen > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: maxLen > 0 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 16,
        icon: complete && maxLen > 0 ? "check" : null,
    });
    const pathTxt = bestPath || "(no file found yet)";
    svg.appendChild(
        svgEl("text", { x: 232, y: retCy, fill: maxLen > 0 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(pathTxt, 636, 12.5, 9, true), "dominant-baseline": "central" }, pathTxt)
    );

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderFilePathSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 388,
    title: "388. Longest Absolute File Path — Depth Table",
    subtitle:
        "Stores active directory lengths (`token.size() + 1`) by indentation depth and sums `dirLen[0..depth-1] + token.size()` for every file.",
    stageOnly: true,
    presets: [
        {
            name: "Example 2 (Deep File)",
            input: { input: "dir\\n\\tsubdir1\\n\\t\\tfile1.ext\\n\\t\\tsubsubdir1\\n\\tsubdir2\\n\\t\\tsubsubdir2\\n\\t\\t\\tfile2.ext" },
        },
        {
            name: "Example 1 (Simple)",
            input: { input: "dir\\n\\tsubdir1\\n\\tsubdir2\\n\\t\\tfile.ext" },
        },
        {
            name: "No Files",
            input: { input: "a\\n\\tb\\n\\t\\tc" },
        },
        {
            name: "Root File",
            input: { input: "readme.md\\ndir\\n\\tsub\\n\\t\\ta.txt" },
        },
    ],
    fields: [
        {
            key: "input",
            label: "input (use \\n and \\t escapes)",
            type: "text",
            placeholder: "dir\\n\\tsubdir1\\n\\tsubdir2\\n\\t\\tfile.ext",
        },
    ],
    code: [
        "int lengthLongestPath(string input) {",
        "    string token = \"\";",
        "    int depth = 0;",
        "    vector<int> dirLen(input.size() + 1);",
        "    bool isFile = false;",
        "    int maxLen = 0;",
        "    input += '\\n';  // Sentinel newline",
        "",
        "    for (int i = 0; i < input.size(); ++i) {",
        "        if (input[i] == '\\n') {",
        "            if (isFile) {",
        "                int pathLen = token.size();",
        "                for (int j = 0; j < depth; ++j)",
        "                    pathLen += dirLen[j];",
        "                maxLen = max(maxLen, pathLen);",
        "            } else {",
        "                dirLen[depth] = token.size() + 1;",
        "            }",
        "            depth = 0; token = \"\"; isFile = false;",
        "        } else if (input[i] == '\\t') {",
        "            ++depth;",
        "        } else {",
        "            if (input[i] == '.') isFile = true;",
        "            token += input[i];",
        "        }",
        "    }",
        "    return maxLen;",
        "}",
    ],
    randomInput() {
        const dirs = ["root", "src", "docs", "assets", "lib", "core", "tests"];
        const files = ["main.cpp", "notes.md", "index.js", "config.json", "app.py", "data.csv"];
        const lines = [`${dirs[Math.floor(Math.random() * 2)]}`];
        let depth = 1;
        const count = 4 + Math.floor(Math.random() * 4);
        for (let k = 0; k < count; k += 1) {
            const makeFile = Math.random() < 0.45 || k === count - 1;
            const prefix = "\\t".repeat(depth);
            if (makeFile) {
                lines.push(`${prefix}${files[Math.floor(Math.random() * files.length)]}`);
                depth = Math.max(1, depth - Math.floor(Math.random() * 2));
            } else {
                lines.push(`${prefix}${dirs[1 + Math.floor(Math.random() * (dirs.length - 1))]}`);
                depth = Math.min(3, depth + 1);
            }
        }
        return { input: lines.join("\\n") };
    },
    trace(rawInput) {
        const decoded = decodeEscapes(rawInput?.input);
        if (!decoded.trim()) {
            throw new Error("input must be a non-empty filesystem string.");
        }

        const rawLines = `${decoded}\n`.split("\n");
        // Drop the trailing empty segment caused by sentinel '\n'
        rawLines.pop();
        const entries = rawLines.map((line) => {
            let depth = 0;
            while (depth < line.length && line[depth] === "\t") depth += 1;
            const token = line.slice(depth);
            const isFile = token.includes(".");
            return { depth, token, isFile };
        });

        const dirLen = [];
        const dirNames = [];
        const dirEntryIdx = [];
        let maxLen = 0;
        let maxDepthSeen = 0;
        let bestPath = "";
        let bestEntryIndices = new Set();
        const steps = [];

        steps.push(
            makeStep("Initialize parser & dirLen[]", "Append sentinel '\\n' so the last line is processed inside the loop.", {
                entries, activeIdx: null, activeDepth: 0, activeToken: "", activeIsFile: false,
                formulaText: "dirLen[depth] = token.size() + 1  (for directories)",
                dirLen: [...dirLen], dirNames: [...dirNames], maxDepthSeen: 0,
                maxLen: 0, bestPath: "", bestEntryIndices: new Set(),
                usedDepths: new Set(), writtenDepth: null,
                badgeText: "INIT", badgeTone: "neutral", badgeIcon: null, complete: false,
            })
        );

        entries.forEach((entry, idx) => {
            const { depth, token, isFile } = entry;
            maxDepthSeen = Math.max(maxDepthSeen, depth);

            if (isFile) {
                let pathLen = token.length;
                const terms = [];
                const pathParts = [];
                const usedDepths = new Set();
                const ancestorIndices = new Set([idx]);

                for (let j = 0; j < depth; j += 1) {
                    const segLen = dirLen[j] ?? 0;
                    pathLen += segLen;
                    terms.push(`dirLen[${j}](${segLen})`);
                    if (dirNames[j] !== undefined) pathParts.push(dirNames[j]);
                    if (dirEntryIdx[j] !== undefined) ancestorIndices.add(dirEntryIdx[j]);
                    usedDepths.add(j);
                }
                pathParts.push(token);
                const fullPath = pathParts.join("/");
                const improved = pathLen > maxLen;
                if (improved) {
                    maxLen = pathLen;
                    bestPath = fullPath;
                    bestEntryIndices = ancestorIndices;
                }
                const lhs = terms.length > 0 ? `${terms.join(" + ")} + ${token.length}` : `${token.length}`;
                const formulaText = `pathLen = ${lhs} = ${pathLen}  ${improved ? `> prev -> maxLen = ${maxLen}` : `<= maxLen(${maxLen})`}`;

                if (steps.length < 178) {
                    steps.push(
                        makeStep(
                            improved ? `New max: ${fullPath} (${pathLen})` : `File ${token} (${pathLen})`,
                            improved
                                ? `Found longer file path \`${fullPath}\` with length ${pathLen}.`
                                : `Path length ${pathLen} does not beat current maxLen = ${maxLen}.`,
                            {
                                entries, activeIdx: idx, activeDepth: depth, activeToken: token, activeIsFile: true,
                                formulaText,
                                dirLen: [...dirLen], dirNames: [...dirNames], maxDepthSeen,
                                maxLen, bestPath, bestEntryIndices: new Set(bestEntryIndices),
                                usedDepths, writtenDepth: null,
                                badgeText: improved ? `NEW MAX ${maxLen}` : `LEN ${pathLen}`,
                                badgeTone: improved ? "emerald" : "indigo",
                                badgeIcon: improved ? "check" : null,
                                complete: false,
                            }
                        )
                    );
                }
            } else {
                dirLen[depth] = token.length + 1;
                dirNames[depth] = token;
                dirEntryIdx[depth] = idx;
                const formulaText = `dirLen[${depth}] = token.size() + 1 = ${token.length} + 1 = ${dirLen[depth]}  (for "${token}/")`;
                if (steps.length < 178) {
                    steps.push(
                        makeStep(
                            `Store dirLen[${depth}] = ${dirLen[depth]}`,
                            `Directory \`${token}\` at depth ${depth}: save length ${token.length} + 1 for '/'.`,
                            {
                                entries, activeIdx: idx, activeDepth: depth, activeToken: token, activeIsFile: false,
                                formulaText,
                                dirLen: [...dirLen], dirNames: [...dirNames], maxDepthSeen,
                                maxLen, bestPath, bestEntryIndices: new Set(bestEntryIndices),
                                usedDepths: new Set(), writtenDepth: depth,
                                badgeText: `SET D${depth}`,
                                badgeTone: "teal",
                                badgeIcon: "right",
                                complete: false,
                            }
                        )
                    );
                }
            }
        });

        steps.push(
            makeStep(
                `Complete: return ${maxLen}`,
                maxLen > 0 ? `Longest absolute file path is \`${bestPath}\` (${maxLen} chars).` : "No files found in input; return 0.",
                {
                    entries, activeIdx: null, activeDepth: 0, activeToken: "", activeIsFile: false,
                    formulaText: maxLen > 0 ? `return maxLen = ${maxLen}` : "return 0  (no file entries)",
                    dirLen: [...dirLen], dirNames: [...dirNames], maxDepthSeen,
                    maxLen, bestPath, bestEntryIndices: new Set(bestEntryIndices),
                    usedDepths: new Set(), writtenDepth: null,
                    badgeText: `RETURN ${maxLen}`,
                    badgeTone: maxLen > 0 ? "emerald" : "crimson",
                    badgeIcon: maxLen > 0 ? "check" : "cross",
                    complete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: maxLen, computationComplete: true });
        if (steps.length < entries.length + 2) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
