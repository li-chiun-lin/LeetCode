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

function paint({ tokens, dirs, i, result }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 856, 250);
    function strip(items, y, start, active) {
        const shown = items.slice(start, start + 7);
        if (!shown.length) label(460, y, "∅", 120, P.textMuted);
        const dx = 798 / Math.max(1, shown.length);
        shown.forEach((word, j) => {
            const index = start + j;
            const tone = index === active ? "brass" : y === 124 ? "indigo" : "teal";
            tile(61 + (j + 0.5) * dx, y, dx - 9, 42, word, tone);
        });
        if (start) label(46, y, "…", 22);
        if (start + shown.length < items.length) label(874, y, "…", 22);
    }
    pill(460, 82, 158, `Tokens · ${tokens.length}`, "indigo");
    strip(tokens, 124, Math.max(0, i - 3), i);
    arc(460, 150, 460, 192, 0);
    strip(dirs, 220, i < tokens.length ? Math.max(0, dirs.length - 7) : 0, -1);
    label(460, 274, `front  ←  deque · ${dirs.length}  →  back`, 640, P.tealBright);
    metrics(351, [["canonical path", result || "…", "emerald"]]);
}

export default {
    stageOnly: true,
    id: 71,
    title: "71. Simplify Path — Deque Normalization",
    subtitle:
        "Replaces `/` with spaces to split directory tokens, pushes/pops on `dirs`, then drains from the front to build `result` in $O(n)$.",
    presets: [
        { name: "Nested with Parent", input: { path: "/a/./b/../../c/" } },
        { name: "Trailing & Multi Slash", input: { path: "/home//foo/" } },
        { name: "Above Root", input: { path: "/../" } },
        { name: "Triple Dot Name", input: { path: "/a/.../b/./c/../d" } },
    ],
    fields: [
        {
            key: "path",
            label: "path (Unix absolute path)",
            type: "text",
            placeholder: "/a/./b/../../c/",
        },
    ],
    code: [
        "std::replace(path.begin(), path.end(), '/', ' ');",
        "stringstream ss(path);",
        "string token = \"\";",
        "deque<string> dirs;",
        "",
        "while (ss >> token) {",
        "    if (token == \"..\") {",
        "        if (dirs.size()) dirs.pop_back();",
        "    } else if (token == \".\") {",
        "    } else {",
        "        dirs.push_back(token);",
        "    }",
        "}",
        "",
        "if (dirs.empty()) return \"/\";",
        "",
        "string result = \"\";",
        "while (dirs.size()) {",
        "    result += \"/\" + dirs.front();",
        "    dirs.pop_front();",
        "}",
        "return result;",
    ],
    trace(input) {
        const path = input?.path;
        if (typeof path !== "string" || path.trim().length === 0) {
            throw new Error("path must be a non-empty Unix path string.");
        }
        if (path.length > 80) {
            throw new Error("Please keep path length at most 80 characters for clear visualization.");
        }
        if (!path.startsWith("/")) {
            throw new Error("path must be an absolute path starting with '/'.");
        }

        const replaced = path.replaceAll("/", " ");
        const tokens = replaced.split(/\s+/).filter((t) => t.length > 0);
        const dirs = [];
        const steps = [];
        let result = "";
        function emit(i, title, note, badge) {
            const vars = { i, token: tokens[i] ?? "–", dirs: dirs.join("/"), result };
            steps.push(frame(title, note, vars, { height: 487, tokens, dirs: [...dirs], i, result }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        emit(-1, "Split the path", "Replace slashes with spaces and read nonempty tokens from the stream.", "START");
        for (let i = 0; i < tokens.length; ++i) {
            const token = tokens[i];
            if (token === "..") {
                const popped = dirs.pop();
                emit(i, "Move up one directory", popped ? `Remove ${popped} from the back.` : "Already at the root. Stay here.", "PARENT");
            } else if (token === ".") {
                emit(i, "Stay in this directory", "A single dot leaves the deque unchanged.", "SKIP");
            } else {
                dirs.push(token);
                emit(i, "Append a directory", "Push the selected token onto the back of the deque.", "PUSH");
            }
        }
        if (!dirs.length) result = "/";
        while (dirs.length) {
            result += "/" + dirs.shift();
            emit(tokens.length, "Consume the front", "Append a slash and the first remaining directory to the output.", "BUILD");
        }
        emit(tokens.length, "Return the canonical path", "The deque is empty. The root alone retains a trailing slash.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
