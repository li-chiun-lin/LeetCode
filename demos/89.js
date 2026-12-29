import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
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

function paint({ seq, bits, i, j, height }, { svg, tile, label, pill, arc }) {
    const binary = v => v.toString(2).padStart(bits, "0");
    drawCard(svg, 32, 58, 856, 130);
    const high = 1 << (bits - 1);
    const src = i ?? 0;
    const dest = j ?? seq.length - 1;
    function word(cx, v, name, tone) {
        label(cx, 86, name, 264, TONES[tone].fg, 14);
        binary(v).split("").forEach((b, k) =>
            tile(cx + (k - (bits - 1) / 2) * 46, 137, 40, 50, b, k ? tone : "brass", 23));
    }
    word(211, seq[src], "prev[" + src + "]", "indigo");
    word(709, seq[src] | high, "prev[" + dest + "]", "teal");
    pill(460, 103, 168, "OR  " + binary(high));
    arc(351, 136, 569, 136, 22);
    drawCard(svg, 32, 201, 856, height - 304);
    label(460, 224, bits + " bits   /   " + seq.length + " slots   •   gold marks the changed bit from the preceding word", 806, P.textMuted, 14);
    const cols = Math.min(8, seq.length);
    const dx = Math.min(144, 822 / cols);
    seq.forEach((v, k) => {
        const x = 460 + (k % cols - (cols - 1) / 2) * dx, y = 273 + 70 * Math.floor(k / cols);
        const tone = k === i ? "indigo" : k === j ? "brass" : k >= high && v != null ? "teal" : "neutral";
        tile(x, y, dx - 8, 60, "", tone);
        label(x, y - 14, "#" + k + "  " + (v ?? "–"), dx - 16, TONES[tone].fg, 12);
        if (v == null) return;
        const diff = k && seq[k - 1] != null ? v ^ seq[k - 1] : 0;
        binary(v).split("").forEach((b, p) =>
            label(x + (p - (bits - 1) / 2) * 15, y + 10, b, 15, diff & (high >> p) ? P.brassBright : P.text, 19));
    });
}

export default {
    stageOnly: true,
    id: 89,
    title: "89. Gray Code",
    subtitle:
        "Builds the $n$-bit reflected binary Gray code recursively by doubling `prev` and mirroring with `highBit = 1 << (n - 1)`.",
    presets: [
        { name: "n = 2", input: { n: 2 } },
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 1", input: { n: 1 } },
    ],
    fields: [
        { key: "n", label: "n (number of bits, 1 to 5)", type: "number", placeholder: "3" },
    ],
    code: [
        "vector<int> grayCode(int n) {",
        "    if (n == 1)",
        "        return {0, 1};",
        "    vector<int> prev = grayCode(n - 1);",
        "    int size = prev.size();",
        "    prev.resize(size + size);",
        "    unsigned int highBit = 1 << (n - 1);",
        "    for (int i = 0, j = prev.size() - 1; i < j; ++i, --j)",
        "        prev[j] = prev[i] | highBit;",
        "    return prev;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 5) {
            throw new Error("n must be an integer between 1 and 5.");
        }

        const steps = [];
        function emit(seq, bits, line, title, note, i, j, done = false) {
            const height = 344 + 70 * Math.ceil(seq.length / 8);
            steps.push(frame(line, title, note, { bits, size: seq.length, highBit: 1 << (bits - 1), i, j },
                { seq: [...seq], bits, i, j, height }, done ? "COMPLETE" : "REFLECT", done ? "emerald" : "brass"));
        }
        function build(bits) {
            if (bits === 1) {
                emit([0, 1], 1, 2, "Start with 0 and 1", "The two one-bit words differ in exactly one position.", 0, 1);
                return [0, 1];
            }
            const prev = build(bits - 1);
            const size = prev.length, highBit = 1 << (bits - 1);
            prev.push(...Array(size).fill(null));
            emit(prev, bits, 6, "Double the sequence to " + prev.length + " slots",
                "Reserve the second half for the reflected words. The first transfer is shown above.", null, null);
            for (let i = 0, j = prev.length - 1; i < j; ++i, --j) {
                prev[j] = prev[i] | highBit;
                emit(prev, bits, 8, "Mirror slot " + i + " into slot " + j,
                    "Set the new high bit. The lower bits stay unchanged as the two indices move inward.", i, j);
            }
            return prev;
        }
        const result = build(n);
        emit(result, n, n === 1 ? 2 : 9, "Return " + result.length + " Gray words",
            "Even the last and first words differ by one bit, so the sequence closes into a cycle.", 0, result.length - 1, true);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
