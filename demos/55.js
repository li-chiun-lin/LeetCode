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

function paint({ nums, i, furthest, prevFurthest, round, reach, result }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(92, 806 / nums.length);
    const x = j => 460 + (j - (nums.length - 1) / 2) * dx;
    const last = nums.length - 1;
    drawCard(svg, 32, 58, 856, 245);
    nums.forEach((v, j) => {
        const tone = j === last && result !== null ? result ? "emerald" : "crimson" :
            j === i ? "brass" : j <= prevFurthest ? "indigo" : j <= furthest ? "teal" : "neutral";
        tile(x(j), 149, dx - 4, 44, v, tone);
        label(x(j), 188, j, dx, P.textMuted, 12);
        if (j === i) pill(x(j), 217, 38, "i");
    });
    if (reach > i && i >= 0 && i < last) arc(x(i), 124, x(Math.min(reach, last)), 124, -100);
    for (const [k, limit, color] of [[0, prevFurthest, P.indigo], [1, furthest, P.tealBright]]) {
        const y = 245 + k * 24;
        const end = x(Math.min(limit, last)) + dx / 2;
        drawCard(svg, x(0) - dx / 2, y, end - x(0) + dx / 2, 6, color, 0, color, 3);
        svg.appendChild(svgEl("circle", { cx: end, cy: y + 3, r: 6, fill: color }));
    }
    metrics(346, [["round", round, "brass"], ["scan through", prevFurthest, "indigo"], ["reach", reach ?? "–", "brass"], ["furthest", furthest]]);
}

const MAX_TRACE_STEPS = 120;

export default {
    stageOnly: true,
    id: 55,
    title: "55. Jump Game — Frontier Expansion",
    subtitle:
        "Repeatedly scans `1..prevFurthest` from `cur = 0` to expand `furthest` until reaching `n - 1` or stalling (`furthest == prevFurthest`).",
    presets: [
        { name: "Reachable", input: { nums: [2, 3, 1, 1, 4] } },
        { name: "Blocked at 0", input: { nums: [3, 2, 1, 0, 4] } },
        { name: "Slow O(n²) Case", input: { nums: [1, 1, 1, 1, 1] } },
        { name: "Single Element", input: { nums: [0] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (non-negative integers)",
            type: "array",
            placeholder: "2, 3, 1, 1, 4",
        },
    ],
    code: [
        "bool canJump(vector<int>& nums) {",
        "    if (nums.size() == 1) return true;",
        "    int n = nums.size();",
        "    int cur = 0;",
        "    int furthest = nums[cur];",
        "    while (cur + furthest < n - 1) {",
        "        int prevFurthest = furthest;",
        "        for (int i = 1; i <= prevFurthest && cur + i < n; ++i) {",
        "            int reach = cur + i + nums[cur + i];",
        "            furthest = max(furthest, reach);",
        "        }",
        "        if (furthest == prevFurthest) return false;",
        "    }",
        "    return true;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 non-negative integer.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All elements in nums must be non-negative integers.");
        }

        const n = nums.length;
        const steps = [];
        let playbackTruncated = false;
        const cur = 0;
        let furthest = nums[cur], prevFurthest = furthest, round = 0, scans = 0;
        function emit(i, reach, title, note, result = null) {
            if (steps.length >= MAX_TRACE_STEPS && result === null) {
                playbackTruncated = true;
                return;
            }
            const vars = { cur, i, round, scans, prevFurthest, furthest, reach: reach ?? "–", result: result ?? "pending" };
            steps.push(frame(title, note, vars, { height: 482, nums, i, reach, prevFurthest, furthest, round, result },
                result === null ? "EXPLORE" : "RETURN", result === null ? "brass" : result ? "emerald" : "crimson"));
        }
        if (n === 1) {
            emit(0, null, "Return true", "The starting slot is already the destination.", true);
            Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated });
            return steps;
        }
        emit(0, furthest, "Set the initial reach", "Blue marks the current scan limit. Teal tracks the furthest reachable index.", null);
        while (cur + furthest < n - 1) {
            prevFurthest = furthest;
            ++round;
            emit(-1, null, `Freeze round ${round} at ${prevFurthest}`, "Start scanning at index 1 each round. Newly reached slots wait for the next round.");
            for (let i = 1; i <= prevFurthest && cur + i < n; ++i) {
                ++scans;
                const reach = cur + i + nums[cur + i];
                const improved = reach > furthest;
                furthest = Math.max(furthest, reach);
                emit(i, reach, `${i} + ${nums[i]} = ${reach}`, improved ? "Extend the teal frontier and keep the blue scan limit fixed." :
                    "This jump stays within the known reach.");
            }
            if (furthest === prevFurthest) {
                emit(-1, null, "Return false", `The scan stalled at ${furthest}. The destination at ${n - 1} remains unreachable.`, false);
                Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated });
                return steps;
            }
        }
        emit(-1, null, "Return true", `Reach ${furthest} covers index ${n - 1} after ${scans} probes.` +
            (steps.length >= MAX_TRACE_STEPS ? " Playback shows the first 120 moves." : ""), true);
        Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated });
        return steps;
    },
};
