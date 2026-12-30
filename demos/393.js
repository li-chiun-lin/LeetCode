/**
 * Interactive atelier SVG visualization for LeetCode #393: UTF-8 Validation.
 * Grounded strictly in `0/393. UTF-8 Validation.md`:
 *   - int continuationCount = 0;
 *   - If continuationCount > 0: check (byte & 0xc0) != 0x80 -> false; --continuationCount.
 *   - Else: count leading 1-bits using shifted = byte; while (shifted & 0x80) { ++continuationCount; shifted <<= 1; }
 *           if (continuationCount > 4 || continuationCount == 1) return false;
 *           if (continuationCount > 0) --continuationCount;
 *   - Return continuationCount == 0;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function toBin8(val) {
    return (val & 0xff).toString(2).padStart(8, "0");
}

function toHex2(val) {
    return `0x${(val & 0xff).toString(16).toUpperCase().padStart(2, "0")}`;
}

function renderUtf8Svg(snap) {
    const totalH = 516;
    const svg = createAtelierCanvas(920, totalH, `UTF-8 Validation state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "393. UTF-8 Validation",
        subtitle: `|  ${snap.data.length} bytes  |  Prefix bit decoder`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Byte Stream Card
    const streamY = 60;
    const streamH = 148;
    drawCard(svg, 32, streamY, 856, streamH, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: streamY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BYTE STREAM"));

    const n = snap.data.length;
    const maxTiles = Math.min(n, 14);
    const gap = maxTiles <= 8 ? 14 : 7;
    const tileW = Math.min(82, Math.floor((808 - (maxTiles - 1) * gap) / Math.max(1, maxTiles)));
    const tileH = 68;
    const rowW = maxTiles * tileW + (maxTiles - 1) * gap;
    const startX = (920 - rowW) / 2;
    const tileY = streamY + 44;

    const visibleStart = n <= 14 ? 0 : Math.max(0, Math.min(n - 14, snap.activeIdx - 6));
    const visibleEnd = Math.min(n, visibleStart + 14);

    for (let idx = visibleStart; idx < visibleEnd; idx += 1) {
        const local = idx - visibleStart;
        const x = startX + local * (tileW + gap);
        const cx = x + tileW / 2;
        const val = snap.data[idx];
        const meta = snap.byteMeta[idx];
        const isActive = idx === snap.activeIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;

        if (meta?.status === "bad") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (meta?.role === "header") {
            fill = isActive ? PALETTE.brassBg : PALETTE.indigoBg;
            border = isActive ? PALETTE.brass : PALETTE.indigo;
            fg = isActive ? PALETTE.brassBright : PALETTE.indigo;
        } else if (meta?.role === "cont") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        } else if (meta?.role === "ascii") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        }

        if (isActive) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: tileY - 3.5, width: tileW + 7, height: tileH + 7, rx: 12, fill: "none", stroke: border, "stroke-width": 2.4, "stroke-opacity": 0.6 }));
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": isActive ? 2.1 : 1.3 }));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + 20, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), tileW - 8, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + 40, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, toHex2(val)));
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + 56, fill: meta?.status === "bad" ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, meta ? meta.tag : "WAIT")
        );
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 14, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));
    }

    // 2. Middle Left Card: 8-bit Register Inspector
    const midY = 222;
    const midH = 198;
    drawCard(svg, 32, midY, 470, midH, snap.isBad ? PALETTE.crimson : PALETTE.border, snap.isBad ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "8-BIT REGISTER")
    );

    const activeVal = snap.activeIdx >= 0 && snap.activeIdx < n ? snap.data[snap.activeIdx] : null;
    if (activeVal === null) {
        svg.appendChild(svgEl("text", { x: 267, y: midY + 108, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.done ? "End of byte stream" : "Ready to inspect byte[0]"));
    } else {
        const binStr = toBin8(activeVal);
        const bitW = 46;
        const bitH = 52;
        const bitGap = 7;
        const bx0 = 54;
        const by0 = midY + 58;

        for (let b = 0; b < 8; b += 1) {
            const x = bx0 + b * (bitW + bitGap);
            const bit = binStr[b];
            const isPrefix = b < snap.prefixLen;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;

            if (isPrefix) {
                if (snap.isBad) {
                    fill = PALETTE.crimsonBg;
                    border = PALETTE.crimson;
                    fg = PALETTE.crimsonBright;
                } else if (snap.mode === "cont") {
                    fill = PALETTE.tealBg;
                    border = PALETTE.teal;
                    fg = PALETTE.tealBright;
                } else if (snap.leadingOnes === 0) {
                    fill = PALETTE.emeraldBg;
                    border = PALETTE.emerald;
                    fg = PALETTE.emerald;
                } else {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                }
            }

            svg.appendChild(svgEl("text", { x: x + bitW / 2, y: by0 - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `b${7 - b}`));
            svg.appendChild(svgEl("rect", { x, y: by0, width: bitW, height: bitH, rx: 8, fill, stroke: border, "stroke-width": isPrefix ? 2 : 1.2 }));
            svg.appendChild(svgEl("text", { x: x + bitW / 2, y: by0 + bitH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, bit));
        }

        // Mask alignment label
        const maskStr = snap.mode === "cont" ? "mask 0xC0 = 11000000   (must match 10xxxxxx)" : "scan 0x80 = 10000000   (count leading 1-bits)";
        drawCard(svg, 54, midY + 128, 417, 46, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 262, y: midY + 151, fill: snap.isBad ? PALETTE.crimsonBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(maskStr, 396, 11.2, 8.8, true), "text-anchor": "middle", "dominant-baseline": "central" }, maskStr));
    }

    // 3. Middle Right Card: Decoder State
    drawCard(svg, 518, midY, 370, midH, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 538, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DECODER STATE"));

    drawCard(svg, 536, midY + 42, 160, 62, snap.continuationCount > 0 ? PALETTE.teal : PALETTE.emerald, 1.4, snap.continuationCount > 0 ? PALETTE.tealBg : PALETTE.emeraldBg, 9);
    svg.appendChild(svgEl("text", { x: 616, y: midY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "continuationCount"));
    svg.appendChild(svgEl("text", { x: 616, y: midY + 86, fill: snap.continuationCount > 0 ? PALETTE.tealBright : PALETTE.emerald, "font-family": FONT_MONO, "font-size": 22, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(snap.continuationCount)));

    drawCard(svg, 710, midY + 42, 160, 62, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 790, y: midY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "expected mode"));
    svg.appendChild(svgEl("text", { x: 790, y: midY + 86, fill: snap.mode === "cont" ? PALETTE.tealBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.mode === "cont" ? "10xxxxxx" : "HEADER"));

    drawCard(svg, 536, midY + 120, 334, 54, snap.isBad ? PALETTE.crimson : PALETTE.border, 1.2, snap.isBad ? PALETTE.crimsonBg : PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 703, y: midY + 147, fill: snap.isBad ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.detailText, 314, 11.2, 8.6, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.detailText)
    );

    // 4. Return Card
    const retY = 434;
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    if (snap.done) {
        drawPill(svg, 212, retCy, 132, 34, snap.result ? "true" : "false", {
            fill: snap.result ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: snap.result ? PALETTE.emerald : PALETTE.crimson,
            fg: snap.result ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            icon: snap.result ? "check" : "cross",
            iconScale: 0.92,
        });
    } else {
        drawPill(svg, 212, retCy, 132, 32, "decoding...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 530, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerText
        )
    );

    return svg;
}

function makeStep(title, note, vars, snap) {
    return {
        title,
        note,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderUtf8Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 393,
    title: "393. UTF-8 Validation — Prefix Bit Decoder",
    subtitle:
        "Counts leading 1-bits on header bytes and verifies `10xxxxxx` via `(byte & 0xc0) != 0x80` for each expected continuation byte.",
    stageOnly: true,
    presets: [
        { name: "Valid 2B + 1B", input: { data: [197, 130, 1] } },
        { name: "Bad Continuation", input: { data: [235, 140, 4] } },
        { name: "Valid 4B + ASCII", input: { data: [240, 162, 138, 147, 65] } },
        { name: "Truncated (false)", input: { data: [228, 189] } },
    ],
    fields: [
        {
            key: "data",
            label: "data (comma-separated byte integers 0..255)",
            type: "array",
            placeholder: "197, 130, 1",
        },
    ],
    code: [
        "int continuationCount = 0;",
        "",
        "for (int byte : data) {",
        "    if (continuationCount > 0) {",
        "        if ((byte & 0xc0) != 0x80) return false;",
        "        --continuationCount;",
        "    } else {",
        "        int shifted = byte;",
        "        while (shifted & 0x80) {",
        "            ++continuationCount;",
        "            shifted <<= 1;",
        "        }",
        "        if (continuationCount > 4 || continuationCount == 1)",
        "            return false;",
        "        if (continuationCount > 0) --continuationCount;",
        "    }",
        "}",
        "",
        "return continuationCount == 0;",
    ],
    randomInput() {
        const out = [];
        const chars = 1 + Math.floor(Math.random() * 3);
        for (let c = 0; c < chars; c += 1) {
            const kind = 1 + Math.floor(Math.random() * 4);
            if (kind === 1) {
                out.push(Math.floor(Math.random() * 128));
            } else if (kind === 2) {
                out.push(0xc0 | Math.floor(Math.random() * 32));
                out.push(0x80 | Math.floor(Math.random() * 64));
            } else if (kind === 3) {
                out.push(0xe0 | Math.floor(Math.random() * 16));
                out.push(0x80 | Math.floor(Math.random() * 64));
                out.push(0x80 | Math.floor(Math.random() * 64));
            } else {
                out.push(0xf0 | Math.floor(Math.random() * 8));
                out.push(0x80 | Math.floor(Math.random() * 64));
                out.push(0x80 | Math.floor(Math.random() * 64));
                out.push(0x80 | Math.floor(Math.random() * 64));
            }
        }
        if (Math.random() < 0.35 && out.length > 0) {
            const mode = Math.floor(Math.random() * 2);
            if (mode === 0) {
                out[out.length - 1] ^= 0x40;
            } else {
                out.push(0xf8);
            }
        }
        return { data: out.slice(0, 12) };
    },
    trace(input) {
        const data = input?.data;
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("data must contain at least 1 byte integer.");
        }
        if (data.length > 24) {
            throw new Error("Please enter at most 24 bytes in data for clear visualization.");
        }
        if (!data.every((x) => Number.isInteger(x) && x >= 0 && x <= 255)) {
            throw new Error("All bytes in data must be integers in the range 0..255.");
        }

        let continuationCount = 0;
        const byteMeta = Array(data.length).fill(null);
        const steps = [];

        steps.push(
            makeStep(
                "Initialize `continuationCount = 0`",
                "Ready to scan each byte in `data` and validate UTF-8 header/continuation bit patterns.",
                { continuationCount: 0, length: data.length },
                {
                    data,
                    byteMeta: [...byteMeta],
                    activeIdx: -1,
                    continuationCount: 0,
                    mode: "header",
                    prefixLen: 0,
                    leadingOnes: 0,
                    isBad: false,
                    done: false,
                    result: false,
                    detailText: "Waiting for header byte",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    footerText: "return continuationCount == 0 at end of stream",
                }
            )
        );

        for (let idx = 0; idx < data.length; idx += 1) {
            const byte = data[idx];

            if (continuationCount > 0) {
                const ok = (byte & 0xc0) === 0x80;
                if (!ok) {
                    byteMeta[idx] = { role: "bad", status: "bad", tag: "BAD" };
                    steps.push(
                        makeStep(
                            `data[${idx}] = ${byte} (${toHex2(byte)}): invalid continuation -> false`,
                            `Expected 10xxxxxx ((byte & 0xc0) == 0x80), got ${toBin8(byte)}.`,
                            { idx, byte, bin: toBin8(byte), continuationCount, result: false },
                            {
                                data,
                                byteMeta: [...byteMeta],
                                activeIdx: idx,
                                continuationCount,
                                mode: "cont",
                                prefixLen: 2,
                                leadingOnes: 0,
                                isBad: true,
                                done: true,
                                result: false,
                                detailText: `(${toHex2(byte)} & 0xC0) = ${toHex2(byte & 0xc0)} != 0x80`,
                                badgeText: "INVALID CONT",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                footerText: `Expected continuation byte at index ${idx}`,
                            }
                        )
                    );
                    Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                    return steps;
                }
                continuationCount -= 1;
                byteMeta[idx] = { role: "cont", status: "ok", tag: "CONT" };
                steps.push(
                    makeStep(
                        `data[${idx}] = ${byte} (${toHex2(byte)}): valid continuation`,
                        `Prefix matches 10xxxxxx. Remaining continuationCount = ${continuationCount}.`,
                        { idx, byte, bin: toBin8(byte), continuationCount },
                        {
                            data,
                            byteMeta: [...byteMeta],
                            activeIdx: idx,
                            continuationCount,
                            mode: "cont",
                            prefixLen: 2,
                            leadingOnes: 0,
                            isBad: false,
                            done: false,
                            result: false,
                            detailText: `10xxxxxx OK -> remaining = ${continuationCount}`,
                            badgeText: "CONT OK",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            footerText: `Processed ${idx + 1} / ${data.length} bytes`,
                        }
                    )
                );
            } else {
                let shifted = byte;
                while (shifted & 0x80) {
                    continuationCount += 1;
                    shifted <<= 1;
                }
                const leadingOnes = continuationCount;
                const prefixLen = Math.min(8, leadingOnes + 1);

                if (continuationCount > 4 || continuationCount === 1) {
                    byteMeta[idx] = { role: "bad", status: "bad", tag: "BAD HDR" };
                    steps.push(
                        makeStep(
                            `data[${idx}] = ${byte} (${toHex2(byte)}): invalid header (${leadingOnes} leading 1s)`,
                            `Valid headers have 0, 2, 3, or 4 leading 1-bits; got ${leadingOnes}.`,
                            { idx, byte, bin: toBin8(byte), leadingOnes, result: false },
                            {
                                data,
                                byteMeta: [...byteMeta],
                                activeIdx: idx,
                                continuationCount,
                                mode: "header",
                                prefixLen,
                                leadingOnes,
                                isBad: true,
                                done: true,
                                result: false,
                                detailText: `leading 1-bits = ${leadingOnes} (invalid)`,
                                badgeText: "BAD HEADER",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                footerText: `Invalid UTF-8 leading byte at index ${idx}`,
                            }
                        )
                    );
                    Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                    return steps;
                }

                if (continuationCount > 0) {
                    continuationCount -= 1;
                    byteMeta[idx] = { role: "header", status: "ok", tag: `HDR-${leadingOnes}B` };
                    steps.push(
                        makeStep(
                            `data[${idx}] = ${byte} (${toHex2(byte)}): ${leadingOnes}-byte header`,
                            `Counted ${leadingOnes} leading 1-bits -> expect ${continuationCount} continuation byte(s).`,
                            { idx, byte, bin: toBin8(byte), leadingOnes, continuationCount },
                            {
                                data,
                                byteMeta: [...byteMeta],
                                activeIdx: idx,
                                continuationCount,
                                mode: "header",
                                prefixLen,
                                leadingOnes,
                                isBad: false,
                                done: false,
                                result: false,
                                detailText: `${leadingOnes}-byte char -> need ${continuationCount} cont`,
                                badgeText: `${leadingOnes}-BYTE HDR`,
                                badgeTone: "brass",
                                badgeIcon: null,
                                footerText: `Processed ${idx + 1} / ${data.length} bytes`,
                            }
                        )
                    );
                } else {
                    byteMeta[idx] = { role: "ascii", status: "ok", tag: "1-BYTE" };
                    steps.push(
                        makeStep(
                            `data[${idx}] = ${byte} (${toHex2(byte)}): 1-byte ASCII`,
                            `Leading bit is 0 -> complete 1-byte character.`,
                            { idx, byte, bin: toBin8(byte), leadingOnes: 0, continuationCount: 0 },
                            {
                                data,
                                byteMeta: [...byteMeta],
                                activeIdx: idx,
                                continuationCount: 0,
                                mode: "header",
                                prefixLen: 1,
                                leadingOnes: 0,
                                isBad: false,
                                done: false,
                                result: false,
                                detailText: "0xxxxxxx -> 1-byte ASCII complete",
                                badgeText: "1-BYTE OK",
                                badgeTone: "emerald",
                                badgeIcon: "check",
                                footerText: `Processed ${idx + 1} / ${data.length} bytes`,
                            }
                        )
                    );
                }
            }
        }

        const result = continuationCount === 0;
        steps.push(
            makeStep(
                `Return ${result}`,
                result
                    ? "Stream ended with continuationCount == 0; valid UTF-8 encoding."
                    : `Stream truncated with ${continuationCount} continuation byte(s) still missing.`,
                { continuationCount, result },
                {
                    data,
                    byteMeta: [...byteMeta],
                    activeIdx: -1,
                    continuationCount,
                    mode: continuationCount > 0 ? "cont" : "header",
                    prefixLen: 0,
                    leadingOnes: 0,
                    isBad: !result,
                    done: true,
                    result,
                    detailText: result ? "All sequences complete" : `Missing ${continuationCount} cont byte(s)`,
                    badgeText: result ? "VALID UTF-8" : "TRUNCATED",
                    badgeTone: result ? "emerald" : "crimson",
                    badgeIcon: result ? "check" : "cross",
                    footerText: `continuationCount == 0  ->  ${continuationCount} == 0`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
