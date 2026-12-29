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

                paint(state, { svg, label, tile, pill });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ intervals, newInterval, result, axis, active, inserted, rows }, { svg, label, tile, pill }) {
    const dx = Math.min(104, 682 / Math.max(1, axis.length - 1));
    const x = v => 518 + (axis.indexOf(v) - (axis.length - 1) / 2) * dx;
    const base = 110 + rows * 22;
    drawCard(svg, 32, 58, 856, base + 164);
    label(104, 88, "Endpoints", 120, P.textMuted, 13);
    axis.forEach((v, j) => {
        const y = 88 + j % rows * 22;
        label(x(v), y, v, Math.min(55, dx * rows - 3), P.textMuted, 13);
        svg.appendChild(svgEl("line", { x1: x(v), x2: x(v), y1: 84 + rows * 22,
            y2: base + 191, stroke: P.borderStrong, "stroke-dasharray": "3 5" }));
    });
    function lane(name, pairs, y, tone, focus) {
        pill(99, y, 110, name, tone);
        if (!pairs.length) label(518, y, "∅", 50, P.textMuted);
        pairs.forEach(([a, b], j) => {
            const ink = TONES[j === focus ? "brass" : tone];
            const l = x(a), r = x(b);
            drawCard(svg, l - 4, y - 8, r - l + 8, 16, ink.border, 1.5, ink.glow, 6);
            for (const cx of new Set([l, r])) svg.appendChild(svgEl("circle", { cx, cy: y, r: 5, fill: ink.fg }));
        });
    }
    lane("input", intervals, base + 16, "indigo", active);
    lane("insert", [newInterval], base + 87, inserted ? "neutral" : "brass", -1);
    lane("result", result, base + 158, "emerald", -1);
    tile(245, base + 268, 425, 62, active >= 0 ? `Read ${fmt(intervals[active])}` : `Insert ${fmt(newInterval)}`, "brass", 17);
    tile(680, base + 268, 415, 62, result.length ? `Tail ${fmt(result.at(-1))}` : "No tail yet", "emerald", 17);
}

function parseIntervals(raw) {
    if (typeof raw !== "string") {
        throw new Error("intervals must be a string such as '1,3; 6,9' (or empty).");
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) return [];
    const parts = trimmed
        .split(";")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
    if (parts.length > 16) {
        throw new Error("Please enter at most 16 intervals.");
    }
    const parsed = parts.map((part, idx) => {
        const nums = part
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x.length > 0)
            .map((x) => Number(x));
        if (nums.length !== 2 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error(`Interval #${idx + 1} must be two integers separated by a comma.`);
        }
        if (nums[0] > nums[1]) {
            throw new Error(`Interval #${idx + 1} (${nums[0]}, ${nums[1]}) has start > end.`);
        }
        return nums;
    });
    for (let i = 1; i < parsed.length; i += 1) {
        if (parsed[i][0] <= parsed[i - 1][1]) {
            throw new Error("intervals must be sorted and non-overlapping.");
        }
    }
    return parsed;
}

const fmt = (p) => `[${p[0]},${p[1]}]`;

export default {
    stageOnly: true,
    id: 57,
    title: "57. Insert Interval — Single-Pass Placement",
    subtitle:
        "Fast-paths tail appends, copies intervals with `intervals[i][0] < newInterval[0]` into `result`, then inserts and merges remaining overlaps.",
    presets: [
        { name: "Example 1", input: { intervals: "1,3; 6,9", newInterval: [2, 5] } },
        { name: "Multi-Merge", input: { intervals: "1,2; 3,5; 6,7; 8,10; 12,16", newInterval: [4, 8] } },
        { name: "Fast Tail Append", input: { intervals: "1,3; 6,9", newInterval: [10, 12] } },
        { name: "Insert at Front", input: { intervals: "3,5; 8,10", newInterval: [1, 2] } },
        { name: "Empty Intervals", input: { intervals: "", newInterval: [5, 7] } },
    ],
    fields: [
        {
            key: "intervals",
            label: "intervals (sorted, non-overlapping 'a,b; ...')",
            type: "text",
            placeholder: "1,3; 6,9",
        },
        {
            key: "newInterval",
            label: "newInterval (two integers, e.g. 2, 5)",
            type: "array",
            placeholder: "2, 5",
        },
    ],
    code: [
        "vector<vector<int>> result;",
        "int n = intervals.size(), i = 0;",
        "if (intervals.size() && intervals.back()[1] < newInterval[0]) {",
        "    intervals.push_back(newInterval);",
        "    return intervals;",
        "}",
        "while (i < n && intervals[i][0] < newInterval[0])",
        "    result.push_back(intervals[i++]);",
        "if (result.empty() || result.back()[1] < newInterval[0])",
        "    result.push_back(newInterval);",
        "else",
        "    result.back()[1] = max(result.back()[1], newInterval[1]);",
        "while (i < n) {",
        "    if (result.back()[1] < intervals[i][0])",
        "        result.push_back(intervals[i]);",
        "    else",
        "        result.back()[1] = max(result.back()[1], intervals[i][1]);",
        "    ++i;",
        "}",
        "return result;",
    ],
    trace(input) {
        const intervals = parseIntervals(input?.intervals);
        const newInterval = input?.newInterval;
        if (
            !Array.isArray(newInterval) ||
            newInterval.length !== 2 ||
            !newInterval.every((v) => Number.isInteger(v))
        ) {
            throw new Error("newInterval must be exactly 2 integers (e.g. '2, 5').");
        }
        if (newInterval[0] > newInterval[1]) {
            throw new Error("newInterval start must be less than or equal to end.");
        }

        const n = intervals.length;
        const result = [];
        const steps = [];
        const axis = [...new Set([...intervals.flat(), ...newInterval])].sort((a, b) => a - b);
        const rows = axis.length > 24 ? 3 : axis.length > 12 ? 2 : 1;
        let i = 0, inserted = false;
        function emit(active, title, note, badge) {
            const vars = { i, inserted, newInterval: fmt(newInterval), result: result.map(fmt).join(", ") || "[]" };
            steps.push(frame(title, note, vars, { height: 515 + rows * 22, intervals, newInterval,
                result: result.map(pair => [...pair]), axis, active, inserted, rows }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        emit(-1, "Align the interval endpoints", "Columns follow endpoint order. Touching endpoints count as overlap.", "START");
        if (n && intervals[n - 1][1] < newInterval[0]) {
            result.push(...intervals, [...newInterval]);
            inserted = true;
            emit(-1, "Append and return", "The last interval ends before the new one begins. No merging is needed.", "RETURN");
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        while (i < n && intervals[i][0] < newInterval[0]) {
            result.push([...intervals[i]]);
            emit(i, "Copy an earlier interval", "Its start precedes the new start. Keep it in the ordered result.", "COPY");
            ++i;
        }
        inserted = true;
        if (!result.length || result.at(-1)[1] < newInterval[0]) {
            result.push([...newInterval]);
            emit(-1, "Append the new interval", "The result is empty or its tail ends strictly before the new start.", "INSERT");
        } else {
            result.at(-1)[1] = Math.max(result.at(-1)[1], newInterval[1]);
            emit(-1, "Merge into the previous interval", "Keep the earlier start and take the larger end.", "MERGE");
        }
        while (i < n) {
            const tail = result.at(-1), next = intervals[i];
            if (tail[1] < next[0]) {
                result.push([...next]);
                emit(i, "Append a disjoint interval", "A gap separates this interval from the tail.", "APPEND");
            } else {
                tail[1] = Math.max(tail[1], next[1]);
                emit(i, "Merge an overlap", "The next start lies within the tail. Keep the larger right endpoint.", "MERGE");
            }
            ++i;
        }
        emit(-1, `Return ${result.length} interval${result.length === 1 ? "" : "s"}`, "The green row is sorted and contains no overlapping intervals.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
