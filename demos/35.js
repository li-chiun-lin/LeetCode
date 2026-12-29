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

function paint({ nums, target, left, right, mid, insert, done }, { svg, label, tile, pill, arc, metrics }) {
    const values = [...nums];
    if (insert) values.splice(left, 0, target);
    const dx = Math.min(92, 802 / values.length);
    const x = i => 460 + (i - (values.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 195);
    values.forEach((v, i) => {
        const tone = i === mid ? done ? "emerald" : "brass" : !done && i >= left && i <= right ? "indigo" : "neutral";
        tile(x(i), 151, dx - 6, 46, v, tone);
        label(x(i), 191, i, dx, P.textMuted, 12);
        if (i === mid) pill(x(i), 84, 68, insert ? "insert" : done ? "found" : "mid", tone);
        if (!done && (i === left || i === right)) pill(x(i), 227, 42,
            left === right ? "L=R" : i === left ? "L" : "R", "indigo");
    });
    if (done) arc(x(mid), 98, x(mid), 125, 0, P.emerald);
    else {
        const dest = nums[mid] < target ? right : left;
        arc(x(mid), 98, x(dest), 125, dest === mid ? 0 : -16);
    }
    metrics(296, [["target", target, "brass"], ["left", left], [done ? "answer" : "mid", mid, done ? "emerald" : "brass"], ["right", right]]);
}

export default {
    stageOnly: true,
    id: 35,
    title: "35. Search Insert Position",
    subtitle:
        "Binary-searches `[left, right]` with `mid = left + (right - left) / 2`; `left` naturally stops at the sorted insertion index.",
    presets: [
        { name: "Found (5)", input: { nums: [1, 3, 5, 6], target: 5 } },
        { name: "Insert Middle (2)", input: { nums: [1, 3, 5, 6], target: 2 } },
        { name: "Insert End (7)", input: { nums: [1, 3, 5, 6], target: 7 } },
        { name: "Insert Front (0)", input: { nums: [1, 3, 5, 6], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (strictly increasing integers)", type: "array", placeholder: "1, 3, 5, 6" },
        { key: "target", label: "target", type: "number", placeholder: "2" },
    ],
    code: [
        "int searchInsert(vector<int>& nums, int target) {",
        "    int left = 0, right = (int)nums.size() - 1;",
        "    while (left <= right) {",
        "        int mid = left + (right - left) / 2;",
        "        if (nums[mid] == target) return mid;",
        "        else if (nums[mid] < target) left = mid + 1;",
        "        else right = mid - 1;",
        "    }",
        "    return left;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;
        if (!Array.isArray(nums) || nums.length > 16 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] <= nums[i - 1]) {
                throw new Error("nums must be sorted in strictly increasing order.");
            }
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }
        const steps = [];
        let left = 0, right = nums.length - 1;
        function emit(mid, title, note, done, insert = false) {
            steps.push(frame(title, note, { left, mid, right, target, ...(done ? { result: mid } : {}) },
                { height: 432, nums, target, left, right, mid, insert, done }, done ? "RETURN" : "BISECT", done ? "emerald" : "brass"));
        }
        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            if (nums[mid] === target) {
                emit(mid, `Return ${mid}`, "The midpoint already holds the target.", true);
                Object.assign(steps.at(-1), { result: mid, computationComplete: true, playbackTruncated: false });
                return steps;
            }
            const advance = nums[mid] < target;
            emit(mid, `Probe index ${mid}`, advance ? `The midpoint is too small. Advance left to ${mid + 1}.` :
                `The midpoint is too large. Reduce right to ${mid - 1}.`, false);
            if (advance) left = mid + 1;
            else right = mid - 1;
        }
        emit(left, `Return insertion index ${left}`, "The interval is empty. Green previews the new slot in sorted order.", true, true);
        Object.assign(steps.at(-1), { result: left, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
