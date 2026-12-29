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
                const H = 462;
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

const MAX_STEPS = 200;

function paint({ nums, path, left, right, target, k, count, latest }, { svg, label, tile, pill, arc, metrics }) {
    const marks = { [left]: ["L", "teal"], [right]: ["R", "brass"] };
    path.forEach((j, depth) => { marks[j] = ["fix " + (depth + 1), "indigo"]; });
    const settled = [];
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
    if (left != null) arc(x(left), 182, x(right), 182, 54);
    if (path.length === 2) arc(x(path[0]), 182, x(path[1]), 182, 54, P.indigo);
    metrics(265, [["k", k, "indigo"], ["residual target", target], ["pair sum", left == null ? "–" : nums[left] + nums[right], "brass"], ["matches", count]]);
    label(460, 333, "Last match   " + (latest || "∅"), 830, P.tealBright, 17);
}

export default {
    stageOnly: true,
    id: 18,
    title: "18. 4Sum — Recursive kSum + Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, prunes `kSum` using exact `minSum` / `maxSum` bounds, and solves `k == 2` with `long long` `twoSum`.",
    presets: [
        { name: "Example 1", input: { nums: [1, 0, -1, 0, -2, 2], target: 0 } },
        { name: "All Twos", input: { nums: [2, 2, 2, 2, 2], target: 8 } },
        { name: "Pruned", input: { nums: [1, 2, 3, 4], target: 100 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 0, -1, 0, -2, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    code: [
        "vector<vector<int>> kSum(vector<int>& nums, long long target, int start, int k) {",
        "    if (start == nums.size() || nums.size() - start < k) return result;",
        "    long long minSum = (long long)nums[start] * k, maxSum = (long long)nums.back() * k;",
        "    if (minSum > target || maxSum < target) return result;",
        "    if (k == 2) return twoSum(nums, target, start);",
        "    for (int i = start; i < nums.size(); ++i)",
        "        if (i == start || nums[i - 1] != nums[i])",
        "            for (auto& sub : kSum(nums, target - nums[i], i + 1, k - 1))",
        "                result.push_back(concat(nums[i], sub));",
        "    return result;",
        "}",
        "sort(begin(nums), end(nums));",
        "return kSum(nums, target, 0, 4);",
    ],
    trace(input) {
        const raw = input?.nums;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12) {
            throw new Error("nums must contain 1 to 12 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const steps = [];
        let playbackTruncated = false;
        const matches = [];
        function emit(title, note, path, k, t, left, right, done = false) {
            if (!done && steps.length >= MAX_STEPS - 1) {
                playbackTruncated = true;
                return;
            }
            const vars = { k, target: t, fixed: path.map(j => nums[j]).join(", "), count: matches.length,
                ...(left == null ? {} : { left, right }), latest: matches.at(-1)?.join(", ") || "" };
            steps.push(frame(title, note, vars, { ...vars, nums, path }, done ? "RETURN" : k === 2 ? "TWO SUM" : "K SUM", done ? "emerald" : "brass"));
        }
        function kSum(t, start, k, path) {
            if (nums.length - start < k) {
                emit("Short suffix", "Fewer than " + k + " numbers remain at index " + start + ". Return no tuples.", path, k, t);
                return [];
            }
            const low = nums[start] * k, high = nums.at(-1) * k;
            if (low > t || high < t) {
                emit("Prune this branch", "Target " + t + " lies outside [" + low + ", " + high + "].", path, k, t);
                return [];
            }
            const result = [];
            if (k === 2) {
                let left = start, right = nums.length - 1;
                while (left < right) {
                    const sum = nums[left] + nums[right];
                    if (sum < t || (left > start && nums[left] === nums[left - 1])) {
                        emit("Advance L", sum < t ? "Pair sum is too small." : "Skip the duplicate left value.", path, k, t, left, right);
                        ++left;
                    } else if (sum > t || (right < nums.length - 1 && nums[right] === nums[right + 1])) {
                        emit("Retreat R", sum > t ? "Pair sum is too large." : "Skip the duplicate right value.", path, k, t, left, right);
                        --right;
                    } else {
                        matches.push([...path, left, right].map(j => nums[j]));
                        emit("Complete a quadruplet", "The pair fills the residual target. Record both values and move both pointers.", path, k, t, left, right);
                        result.push([nums[left++], nums[right--]]);
                    }
                }
                return result;
            }
            for (let i = start; i < nums.length; ++i) {
                if (i !== start && nums[i - 1] === nums[i]) continue;
                const fixed = [...path, i];
                emit("Fix " + nums[i] + " at index " + i, "Search the suffix from " + (i + 1) + " for " + (k - 1) + " more values.", fixed, k - 1, t - nums[i]);
                for (const sub of kSum(t - nums[i], i + 1, k - 1, fixed)) result.push([nums[i], ...sub]);
            }
            return result;
        }
        emit("Sort and start with k = 4", "Each anchor reduces the remaining target. Equal anchors at the same depth are skipped.", [], 4, target);
        const result = kSum(target, 0, 4, []);
        emit("Return " + result.length + " quadruplets", steps.length >= MAX_STEPS - 1 ? "Intermediate frames were capped. All branches were evaluated." : "All distinct anchor and pair choices have been exhausted.", [], 4, target, null, null, true);
        steps.at(-1).vars.result = JSON.stringify(result);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
