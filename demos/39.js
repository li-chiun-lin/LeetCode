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

function paint({ candidates, path, idx, remaining, target, results, total, badge }, { svg, label, tile, pill, arc, metrics }) {
    const stride = Math.min(100, 810 / candidates.length);
    drawCard(svg, 32, 58, 856, 110);
    candidates.forEach((v, i) => {
        const x = 460 + stride * (i - (candidates.length - 1) / 2);
        tile(x, 124, stride - 10, 46, v, i === idx ? badge === "PRUNE" ? "crimson" : "brass" : i < idx ? "indigo" : "neutral");
        if (i === idx) pill(x, 81, 68, `idx ${idx}`);
    });
    const rows = Math.max(1, Math.ceil(path.length / 10));
    drawCard(svg, 32, 180, 856, 55 + rows * 66);
    label(166, 205, "Path · remaining sum", 245, P.textMuted, 14);
    if (!path.length) label(460, 253, `∅   Start at ${target}`, 450, P.indigo);
    let balance = target;
    path.forEach((v, i) => {
        const row = Math.floor(i / 10);
        const dir = row % 2 ? -1 : 1;
        const x = 460 + dir * (i % 10 - 4.5) * 82, y = 247 + row * 66;
        balance -= v;
        if (i % 10) arc(x - 55 * dir, y, x - 28 * dir, y, 0, P.indigo);
        else if (i) arc(x + 28, y - 66, x + 28, y, 0, P.indigo);
        tile(x, y, 52, 33, `+${v}`, balance ? "teal" : "emerald", 16);
        label(x, y + 32, balance, 62, P.textMuted, 13);
    });
    const y = 278 + rows * 66;
    metrics(y, [["target", target], ["remaining", remaining, "brass"], ["solutions", total, "emerald"]]);
    results.forEach((line, i) => label(460, y + 55 + 24 * i, line, 810, P.emerald, 15));
}

const MAX_STEPS = 160;

export default {
    stageOnly: true,
    id: 39,
    title: "39. Combination Sum",
    subtitle:
        "Sorts `candidates` and backtracks from largest index down to `0`, skipping `candidates[idx] > remaining` before recursing.",
    presets: [
        { name: "Example 1", input: { candidates: [2, 3, 6, 7], target: 7 } },
        { name: "Example 2", input: { candidates: [2, 3, 5], target: 8 } },
        { name: "No Solution", input: { candidates: [2], target: 1 } },
        { name: "Larger Combo", input: { candidates: [3, 5, 8], target: 11 } },
    ],
    fields: [
        { key: "candidates", label: "candidates (1 to 8 distinct positive ints)", type: "array", placeholder: "2, 3, 6, 7" },
        { key: "target", label: "target (1 to 20)", type: "number", min: 1, max: 20, placeholder: "7" },
    ],
    code: [
        "void backtrack(vector<int>& candidates, int idx, int remaining,",
        "               vector<int>& path, vector<vector<int>>& result) {",
        "    if (idx < 0) return;",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    while (idx >= 0) {",
        "        if (candidates[idx] > remaining) { --idx; continue; }",
        "        path.push_back(candidates[idx]);",
        "        backtrack(candidates, idx, remaining - candidates[idx], path, result);",
        "        path.pop_back();",
        "        --idx;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.candidates;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 8 || !raw.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("candidates must contain 1 to 8 positive integers.");
        }
        if (new Set(raw).size !== raw.length) {
            throw new Error("candidates must be distinct.");
        }
        if (!Number.isInteger(target) || target < 1 || target > 20) {
            throw new Error("target must be an integer between 1 and 20.");
        }

        const candidates = [...raw].sort((a, b) => a - b);
        const steps = [], path = [], result = [];
        let playbackTruncated = false;
        function emit(idx, remaining, title, note, badge) {
            const done = badge === "RETURN";
            if (steps.length >= MAX_STEPS && !done) {
                playbackTruncated = true;
                return;
            }
            const results = result.slice(-3).map((p, i) => `#${result.length - Math.min(3, result.length) + i + 1}   ${p.join(" + ")} = ${target}`);
            const rows = Math.max(1, Math.ceil(path.length / 10));
            const vars = { idx, remaining, path: path.join(", "), total: result.length };
            if (done) vars.result = JSON.stringify(result);
            steps.push(frame(title, note, vars, { height: 424 + rows * 66 + results.length * 24,
                candidates, path: [...path], idx, remaining, target, results, total: result.length, badge },
                badge, done || badge === "SAVE" ? "emerald" : badge === "PRUNE" ? "crimson" : "brass"));
        }
        function backtrack(idx, remaining) {
            if (idx < 0) return;
            if (!remaining) {
                result.push([...path]);
                emit(idx, 0, `Save combination ${result.length}`, "The path reaches the target. Return to the previous choice.", "SAVE");
                return;
            }
            while (idx >= 0) {
                const value = candidates[idx];
                if (value > remaining) {
                    emit(idx, remaining, `Skip ${value}`, "This value exceeds the balance. Try a smaller candidate.", "PRUNE");
                    --idx;
                    continue;
                }
                path.push(value);
                emit(idx, remaining - value, `Choose ${value}`, "Recurse at the same index to allow reuse. Each node shows the balance below it.", "PICK");
                backtrack(idx, remaining - value);
                path.pop();
                emit(idx, remaining, `Remove ${value}`, "Restore the balance and continue one index to the left.", "POP");
                --idx;
            }
        }
        emit(candidates.length - 1, target, "Sort the candidates", "Start at the largest index and explore choices from right to left.", "START");
        backtrack(candidates.length - 1, target);
        emit(-1, target, `Return ${result.length} combinations`, steps.length >= MAX_STEPS ?
            "Playback stops after 160 moves. The total includes every branch. Recent matches appear above." :
            "All branches are complete. The most recent combinations appear above.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
