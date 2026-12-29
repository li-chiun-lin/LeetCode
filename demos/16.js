import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowSegment, drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = 404;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    const dest = [end, bottom];
                    svg.appendChild(svgEl("path", {
                        d: "M " + x + " " + y + " Q " + mid.join(" ") + " " + dest.join(" "),
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, dest, color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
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

function paint({ nums, target, i, left, right, closest, sum, best }, { svg, label, tile, pill, arc, metrics }) {
    const marks = { [i]: ["i", "indigo"], [left]: ["L", "teal"], [right]: ["R", "brass"] };
    const settled = best;
    const dx = Math.min(85, 828 / Math.max(nums.length, 1));
    const x = j => 460 + (j + 0.5 - nums.length / 2) * dx;
    drawCard(svg, 32, 55, 856, 165);
    if (!nums.length) label(460, 133, "∅", 100);
    nums.forEach((v, j) => {
        const mark = marks[j];
        const tone = mark ? mark[1] : settled.includes(j) ? "emerald" : "neutral";
        tile(x(j), 133, dx - 7, 43, v, tone);
        label(x(j), 171, j, dx - 6, P.textMuted, 12);
        if (mark) pill(x(j), 88, dx - 4, mark[0], tone);
    });
    if (left != null) {
        arc(x(left), 182, x(right), 182, 56);
        drawArrowSegment(svg, [x(i), 188], [x(left) - 10, 188], P.indigo);
    }
    metrics(265, [["sum", sum ?? "…"], ["target", target, "indigo"], ["closest", closest, "brass"], ["best distance", Math.abs(closest - target)]]);
}

export default {
    stageOnly: true,
    id: 16,
    title: "16. 3Sum Closest — Sorted Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, skips duplicate anchors `i`, steers `left` / `right` toward `target`, and returns early on an exact match.",
    presets: [
        { name: "Example 1", input: { nums: [-1, 2, 1, -4], target: 1 } },
        { name: "All Zero", input: { nums: [0, 0, 0], target: 1 } },
        { name: "Exact Hit", input: { nums: [1, 1, 1, 0], target: 2 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "-1, 2, 1, -4" },
        { key: "target", label: "target", type: "number", placeholder: "1" },
    ],
    code: [
        "int len = nums.size();",
        "int closest = accumulate(begin(nums), begin(nums) + 3, 0);",
        "sort(begin(nums), end(nums));",
        "for (int i = 0; i < len - 2; ++i) {",
        "    if (i > 0 && nums[i] == nums[i - 1]) continue;",
        "    int left = i + 1, right = len - 1;",
        "    while (left < right) {",
        "        int sum = nums[i] + nums[left] + nums[right];",
        "        if (sum == target) return sum;",
        "        if (abs(sum - target) < abs(closest - target)) closest = sum;",
        "        if (sum < target) ++left;",
        "        else --right;",
        "    }",
        "}",
        "return closest;",
    ],
    trace(input) {
        const raw = input?.nums;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 3 || raw.length > 16) {
            throw new Error("nums must contain 3 to 16 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        let closest = raw[0] + raw[1] + raw[2];
        const nums = [...raw].sort((a, b) => a - b);
        const len = nums.length;
        const steps = [];
        // The initial sum precedes sorting. Track its original three occurrences even on ties.
        let bestTrip = raw.map((_, j) => j).sort((a, b) => raw[a] - raw[b]).flatMap((id, j) => id < 3 ? [j] : []);
        function emit(title, note, i, left, right, sum, done = false) {
            const vars = { target, closest, ...(i == null ? {} : { i }), ...(left == null ? {} : { left, right }), ...(sum == null ? {} : { sum }) };
            steps.push(frame(title, note, vars, { ...vars, nums, best: bestTrip }, done ? "RETURN" : "TWO POINTERS", done ? "emerald" : "brass"));
        }
        emit("Seed closest with " + closest, "Sum the first three original values before sorting. Green marks the initial choice.");
        for (let i = 0; i < len - 2; ++i) {
            if (i && nums[i] === nums[i - 1]) {
                emit("Skip duplicate anchor", "The preceding anchor already explored this value.", i);
                continue;
            }
            let left = i + 1, right = len - 1;
            while (left < right) {
                const sum = nums[i] + nums[left] + nums[right];
                const exact = sum === target;
                const better = Math.abs(sum - target) < Math.abs(closest - target);
                if (exact || better) {
                    closest = sum;
                    bestTrip = [i, left, right];
                }
                const title = nums[i] + " + " + nums[left] + " + " + nums[right] + " = " + sum;
                if (exact) {
                    emit(title, "Exact match. Return the sum immediately.", i, left, right, sum, true);
                    Object.assign(steps.at(-1), { result: closest, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                emit(title, (better ? "Replace the best sum. " : "Keep the previous best. ") +
                    (sum < target ? "Below target: advance L." : "Above target: retreat R."), i, left, right, sum);
                if (sum < target) ++left;
                else --right;
            }
        }
        emit("Return " + closest, "All anchors are exhausted. Green marks the retained triple.", null, null, null, null, true);
        Object.assign(steps.at(-1), { result: closest, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
