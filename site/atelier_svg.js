/**
 * Shared obsidian atelier SVG primitives for bespoke interactive LeetCode stages.
 * Zero innerHTML — builds every node via document.createElementNS + textContent.
 */

export const SVG_NS = "http://www.w3.org/2000/svg";
let svgSeq = 0;

export const PALETTE = {
    bg: "#0c1219",
    card: "#121b25",
    cardInner: "#0e151e",
    border: "#283647",
    borderStrong: "#3e526a",
    text: "#ebe3d3",
    textMuted: "#a6b2be",
    textSubtle: "#8292a2",
    brass: "#d9a04e",
    brassBright: "#f2c472",
    brassBg: "#282115",
    brassGlow: "#4a381a",
    teal: "#4db8ac",
    tealBright: "#5ed2c5",
    tealBg: "#12282a",
    tealGlow: "#1a4446",
    indigo: "#7c9eda",
    indigoBg: "#162134",
    indigoGlow: "#223454",
    crimson: "#d94b3d",
    crimsonBright: "#f48e82",
    crimsonBg: "#2d181b",
    crimsonGlow: "#4e2326",
    emerald: "#66d48f",
    emeraldBg: "#183429",
    emeraldGlow: "#204a38",
};

export const TONES = {
    neutral: { fill: PALETTE.card, fg: PALETTE.textMuted, border: PALETTE.borderStrong, glow: PALETTE.borderStrong },
    brass: { fill: PALETTE.brassBg, fg: PALETTE.brassBright, border: PALETTE.brass, glow: PALETTE.brassGlow },
    teal: { fill: PALETTE.tealBg, fg: PALETTE.tealBright, border: PALETTE.teal, glow: PALETTE.tealGlow },
    indigo: { fill: PALETTE.indigoBg, fg: PALETTE.indigo, border: PALETTE.indigo, glow: PALETTE.indigoGlow },
    crimson: { fill: PALETTE.crimsonBg, fg: PALETTE.crimsonBright, border: PALETTE.crimson, glow: PALETTE.crimsonGlow },
    emerald: { fill: PALETTE.emeraldBg, fg: PALETTE.emerald, border: PALETTE.emerald, glow: PALETTE.emeraldGlow },
};

export const FONT_TITLE = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
export const FONT_UI = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
export const FONT_MONO = '"JetBrains Mono", Consolas, monospace';

export function nextSvgUid() {
    svgSeq += 1;
    return svgSeq;
}

export function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

export function estTextWidth(text, fontSize, mono = true) {
    const str = String(text ?? "");
    const ratio = mono ? 0.62 : 0.56;
    return str.length * fontSize * ratio;
}

export function fitFontSize(text, maxWidth, baseSize, minSize = 9.0, mono = true) {
    const w = estTextWidth(text, baseSize, mono);
    if (w <= maxWidth || w === 0) return baseSize;
    return Math.max(minSize, (baseSize * maxWidth) / w);
}

export function drawVectorIcon(parent, cx, cy, kind, color, scale = 1.0) {
    const s = scale;
    const sw = (1.9 * s).toFixed(2);
    const common = {
        fill: "none",
        stroke: color,
        "stroke-width": sw,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
    };
    if (kind === "check") {
        const d = `M ${cx - 4.6 * s} ${cy + 0.4 * s} L ${cx - 1.2 * s} ${cy + 3.8 * s} L ${cx + 5.0 * s} ${cy - 3.6 * s}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    } else if (kind === "cross") {
        const r = 3.8 * s;
        const d = `M ${cx - r} ${cy - r} L ${cx + r} ${cy + r} M ${cx - r} ${cy + r} L ${cx + r} ${cy - r}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    } else if (kind === "down") {
        const d = `M ${cx} ${cy - 4.8 * s} L ${cx} ${cy + 4.8 * s} M ${cx - 3.5 * s} ${cy + 1.4 * s} L ${cx} ${cy + 4.8 * s} L ${cx + 3.5 * s} ${cy + 1.4 * s}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    } else if (kind === "right") {
        const d = `M ${cx - 4.8 * s} ${cy} L ${cx + 4.8 * s} ${cy} M ${cx + 1.4 * s} ${cy - 3.5 * s} L ${cx + 4.8 * s} ${cy} L ${cx + 1.4 * s} ${cy + 3.5 * s}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    } else if (kind === "left") {
        const d = `M ${cx + 4.8 * s} ${cy} L ${cx - 4.8 * s} ${cy} M ${cx - 1.4 * s} ${cy - 3.5 * s} L ${cx - 4.8 * s} ${cy} L ${cx - 1.4 * s} ${cy + 3.5 * s}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    } else if (kind === "up_right") {
        const d = `M ${cx - 4.2 * s} ${cy + 4.2 * s} L ${cx + 4.2 * s} ${cy - 4.2 * s} M ${cx - 0.8 * s} ${cy - 4.2 * s} L ${cx + 4.2 * s} ${cy - 4.2 * s} L ${cx + 4.2 * s} ${cy + 0.8 * s}`;
        parent.appendChild(svgEl("path", { d, ...common }));
    }
}

export function drawPill(parent, cx, cy, w, h, text, opts = {}) {
    const {
        fill = PALETTE.card,
        border = PALETTE.borderStrong,
        fg = PALETTE.text,
        fontFamily = FONT_UI,
        fontSize = 11,
        fontWeight = 700,
        icon = null,
        iconScale = 0.88,
        strokeWidth = 1.3,
        letterSpacing = null,
        dashed = null,
    } = opts;

    const g = svgEl("g");
    g.appendChild(
        svgEl("rect", {
            x: cx - w / 2,
            y: cy - h / 2,
            width: w,
            height: h,
            rx: h / 2,
            fill,
            stroke: border,
            "stroke-width": strokeWidth,
            "stroke-dasharray": dashed,
        })
    );

    const effSize = fitFontSize(text, icon ? w - 28 : w - 14, fontSize, 8.2, fontFamily === FONT_MONO);
    if (icon) {
        const tw = estTextWidth(text, effSize, fontFamily === FONT_MONO);
        const gap = 6;
        const iconW = 10 * iconScale;
        const totalW = tw + gap + iconW;
        const textCx = cx - totalW / 2 + tw / 2;
        const iconCx = cx + totalW / 2 - iconW / 2;
        g.appendChild(
            svgEl(
                "text",
                {
                    x: textCx,
                    y: cy,
                    fill: fg,
                    "font-family": fontFamily,
                    "font-size": effSize,
                    "font-weight": fontWeight,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    "letter-spacing": letterSpacing,
                },
                text
            )
        );
        drawVectorIcon(g, iconCx, cy, icon, fg, iconScale);
    } else {
        g.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": fontFamily,
                    "font-size": effSize,
                    "font-weight": fontWeight,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    "letter-spacing": letterSpacing,
                },
                text
            )
        );
    }

    parent.appendChild(g);
    return g;
}

export function drawCard(parent, x, y, w, h, outline = PALETTE.border, borderW = 1.4, fill = PALETTE.card, rx = 12) {
    const rect = svgEl("rect", {
        x,
        y,
        width: w,
        height: h,
        rx,
        fill,
        stroke: outline,
        "stroke-width": borderW,
    });
    parent.appendChild(rect);
    return rect;
}

export function drawArrowhead(parent, p0, p1, color, headLen = 8.5, headHalfW = 4.6) {
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const bx = p1[0] - ux * headLen;
    const by = p1[1] - uy * headLen;
    const px = -uy;
    const py = ux;
    const pts = `${p1[0]},${p1[1]} ${bx + px * headHalfW},${by + py * headHalfW} ${bx - px * headHalfW},${by - py * headHalfW}`;
    parent.appendChild(svgEl("polygon", { points: pts, fill: color }));
}

export function drawArrowSegment(parent, p0, p1, color, opts = {}) {
    const { width = 1.8, headLen = 7.5, headHalfW = 4.2, dashed = null } = opts;
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const endX = p1[0] - ux * (headLen * 0.72);
    const endY = p1[1] - uy * (headLen * 0.72);
    parent.appendChild(
        svgEl("line", {
            x1: p0[0],
            y1: p0[1],
            x2: endX,
            y2: endY,
            stroke: color,
            "stroke-width": width,
            "stroke-linecap": "round",
            "stroke-dasharray": dashed,
        })
    );
    drawArrowhead(parent, p0, p1, color, headLen, headHalfW);
}

export function quadBezierPoint(p0, p1, p2, t) {
    const u = 1 - t;
    return [
        u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ];
}

export function createAtelierCanvas(w, h, ariaLabel) {
    const uid = nextSvgUid();
    const svg = svgEl("svg", {
        class: "pv-atelier-svg",
        viewBox: `0 0 ${w} ${h}`,
        role: "img",
        "aria-label": ariaLabel,
    });

    const defs = svgEl("defs");
    const amberId = `at-amber-${uid}`;
    const indigoId = `at-indigo-${uid}`;

    const amberGrad = svgEl("radialGradient", { id: amberId, cx: "86%", cy: "16%", r: "52%" });
    amberGrad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#d9a04e", "stop-opacity": "0.14" }));
    amberGrad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#0c1219", "stop-opacity": "0" }));
    defs.appendChild(amberGrad);

    const indigoGrad = svgEl("radialGradient", { id: indigoId, cx: "12%", cy: "88%", r: "58%" });
    indigoGrad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#3d5e94", "stop-opacity": "0.15" }));
    indigoGrad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#0c1219", "stop-opacity": "0" }));
    defs.appendChild(indigoGrad);

    svg.appendChild(defs);

    svg.appendChild(svgEl("rect", { x: 0, y: 0, width: w, height: h, fill: PALETTE.bg }));
    svg.appendChild(svgEl("rect", { x: 0, y: 0, width: w, height: h, fill: `url(#${amberId})` }));
    svg.appendChild(svgEl("rect", { x: 0, y: 0, width: w, height: h, fill: `url(#${indigoId})` }));

    // Top 3px brass + crimson atelier accent bar
    svg.appendChild(svgEl("rect", { x: 0, y: 0, width: w, height: 3, fill: PALETTE.brass }));
    svg.appendChild(svgEl("rect", { x: Math.round(w * 0.62), y: 0, width: Math.round(w * 0.26), height: 3, fill: PALETTE.crimson }));

    return svg;
}

export function drawAtelierHeader(svg, { title, subtitle = "", badgeText = "READY", badgeTone = "neutral", badgeIcon = null, width = 920 }) {
    const headerY = 33;
    const badgeW = Math.max(146, Math.min(196, Math.ceil(estTextWidth(badgeText, 11, false) + (badgeIcon ? 42 : 28))));
    const titleMaxW = width - 64 - badgeW - 24;
    const titleSize = fitFontSize(title, Math.max(200, titleMaxW * 0.52), 26, 17, false);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 32,
                y: headerY,
                fill: PALETTE.text,
                "font-family": FONT_TITLE,
                "font-size": titleSize,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            title
        )
    );

    if (subtitle) {
        const subX = 32 + estTextWidth(title, titleSize, false) + 16;
        const subMaxW = width - 32 - badgeW - 18 - subX;
        if (subMaxW > 80) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: subX,
                        y: headerY + 1,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_UI,
                        "font-size": fitFontSize(subtitle, subMaxW, 12, 9.5, false),
                        "dominant-baseline": "central",
                    },
                    subtitle
                )
            );
        }
    }

    const tone = TONES[badgeTone] || TONES.neutral;
    drawPill(svg, width - 32 - badgeW / 2, headerY, badgeW, 28, badgeText, {
        fill: tone.fill,
        border: tone.border,
        fg: tone.fg,
        fontFamily: FONT_UI,
        fontSize: 11,
        fontWeight: 700,
        icon: badgeIcon,
        letterSpacing: "0.05em",
    });
}
