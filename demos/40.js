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

function paint({ candidates, path, i, start, remaining, target, recent, count, badge }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(98, 802 / candidates.length);
    const x = j => 460 + (j - (candidates.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 172);
    candidates.forEach((v, j) => {
        const tone = j === i ? badge === "SKIP" || badge === "PRUNE" ? "crimson" : "brass" :
            path.includes(j) ? "teal" : j < start ? "neutral" : "indigo";
        tile(x(j), 130, dx - 8, 44, v, tone);
        label(x(j), 172, j, dx, P.textMuted, 13);
        if (j === start) pill(x(j), 204, 68, "start", "indigo");
        if (j === i) pill(x(j), 83, 44, "i", tone);
    });
    drawCard(svg, 32, 242, 856, 100);
    if (!path.length) label(460, 292, "∅   Empty path", 450, P.textMuted);
    let sum = target;
    path.forEach((index, j) => {
        const cx = 460 + (j - (path.length - 1) / 2) * 82;
        sum -= candidates[index];
        if (j) arc(cx - 53, 278, cx - 29, 278, 0, P.indigo);
        tile(cx, 278, 54, 36, candidates[index], sum < 0 ? "crimson" : sum ? "teal" : "emerald");
        label(cx, 319, sum, 77, P.textMuted, 13);
    });
    metrics(385, [["target", target], ["remaining", remaining, "brass"], ["combinations", count, "emerald"]]);
    recent.forEach((v, j) => label(460, 440 + 24 * j, v, 808, P.emerald, 15));
}

const MAX_STEPS = 160;

export default {
    stageOnly: true,
    id: 40,
    title: "40. Combination Sum II",
    subtitle:
        "Sorts `candidates` and advances `i` from `startIdx` (`i + 1` on recurse), skipping `i > startIdx && candidates[i] == candidates[i - 1]` to prevent duplicate sets.",
    presets: [
        { name: "Example 1", input: { candidates: [10, 1, 2, 7, 6, 1, 5], target: 8 } },
        { name: "Example 2", input: { candidates: [2, 5, 2, 1, 2], target: 5 } },
        { name: "Many Duplicates", input: { candidates: [1, 1, 1, 2], target: 3 } },
        { name: "No Solution", input: { candidates: [3, 4], target: 2 } },
    ],
    fields: [
        { key: "candidates", label: "candidates (1 to 10 positive ints)", type: "array", placeholder: "10, 1, 2, 7, 6, 1, 5" },
        { key: "target", label: "target (1 to 20)", type: "number", min: 1, max: 20, placeholder: "8" },
    ],
    code: [
        "void backtrack(vector<int>& candidates, vector<int>& path,",
        "               int startIdx, int remaining, vector<vector<int>>& result) {",
        "    if (remaining < 0) return;",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    for (int i = startIdx; i < candidates.size(); ++i) {",
        "        if (i > startIdx && candidates[i] == candidates[i - 1]) continue;",
        "        path.push_back(candidates[i]);",
        "        backtrack(candidates, path, i + 1, remaining - candidates[i], result);",
        "        path.pop_back();",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.candidates;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 10 || !raw.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("candidates must contain 1 to 10 positive integers.");
        }
        if (!Number.isInteger(target) || target < 1 || target > 20) {
            throw new Error("target must be an integer between 1 and 20.");
        }

        const candidates = [...raw].sort((a, b) => a - b);
        const steps = [], path = [], result = [];
        let playbackTruncated = false;
        function emit(start, i, title, note, badge, remaining) {
            const done = badge === "RETURN";
            if (!done && steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            const recent = result.slice(-3).map(row => row.join(" + ") + " = " + target);
            const vars = { startIdx: start, i, remaining, path: path.map(j => candidates[j]).join(", "), count: result.length };
            if (done) vars.result = JSON.stringify(result);
            steps.push(frame(title, note, vars, { height: 522 + 24 * recent.length, candidates, path: [...path],
                start, i, remaining, target, recent, count: result.length, badge }, badge,
                done || badge === "SAVE" ? "emerald" : badge === "PRUNE" || badge === "SKIP" ? "crimson" : "brass"));
        }
        // Keep indices in the visual path so equal values remain distinguishable.
        function backtrack(start, remaining) {
            if (remaining < 0) {
                emit(start, start - 1, "Negative balance", "This branch overshot the target. Return to the previous depth.", "PRUNE", remaining);
                return;
            }
            if (!remaining) {
                result.push(path.map(j => candidates[j]));
                emit(start, start - 1, `Save combination ${result.length}`, "The balance reached zero. Each selected index was used once.", "SAVE", remaining);
                return;
            }
            for (let i = start; i < candidates.length; ++i) {
                if (i > start && candidates[i] === candidates[i - 1]) {
                    emit(start, i, `Skip duplicate at ${i}`, "The previous equal value already started this branch at the same depth.", "SKIP", remaining);
                    continue;
                }
                path.push(i);
                emit(i + 1, i, `Select slot ${i}`, `Recurse from ${i + 1}. The number under each choice gives the remaining sum.`, "PICK", remaining - candidates[i]);
                backtrack(i + 1, remaining - candidates[i]);
                path.pop();
                emit(start, i, `Release slot ${i}`, "Restore the balance and advance to the next sibling.", "POP", remaining);
            }
        }
        emit(0, -1, "Sort candidates in ascending order", "Each level can use only slots at or beyond its start marker.", "START", target);
        backtrack(0, target);
        emit(0, -1, `Return ${result.length} unique combination${result.length === 1 ? "" : "s"}`, steps.length >= MAX_STEPS ?
            "Playback shows the first 160 moves. The count includes all branches." : "All branches are complete. Up to three recent sums appear above.", "RETURN", target);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
