import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                paint(state, { svg, label, tile, pill });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ nums, mask, entries, key, duplicate, height }, { svg, label, tile, pill }) {
    drawCard(svg, 32, 58, 856, 171);
    const dx = Math.min(119, 700 / nums.length);
    ["bit", "sorted", "subset"].forEach((v, i) => label(93, 90 + 52 * i, v, 90, P.textMuted, 14));
    nums.forEach((v, i) => {
        const x = 509 + (i - (nums.length - 1) / 2) * dx;
        const take = mask != null && (mask >> i) & 1;
        pill(x, 90, 91, "b" + i + " = " + (mask == null ? "·" : Number(take)), take ? "brass" : "neutral");
        tile(x, 142, dx - 10, 39, v, take ? "brass" : "neutral");
        tile(x, 194, dx - 10, 39, take ? v : "·", take ? "teal" : "neutral");
    });
    drawCard(svg, 32, 241, 856, height - 344);
    pill(460, 267, 260, "uniqueSubsets  /  " + entries.length, "teal");
    if (!entries.length) label(460, 306, "∅", 80);
    const cols = entries.length > 24 ? 6 : 4;
    const stride = 824 / cols;
    entries.forEach((entry, j) => tile(48 + (j % cols + .5) * stride,
        308 + 33 * Math.floor(j / cols), stride - 7, 28, "[" + entry + "]",
        entry === key ? duplicate ? "crimson" : "emerald" : "neutral", 14));
}

export default {
    stageOnly: true,
    id: 90,
    title: "90. Subsets II",
    subtitle:
        "Sorts `nums`, enumerates all $2^n$ bitmasks (`mask = 0 .. bound - 1`), and inserts each `subset` into `uniqueSubsets` to discard duplicates.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 2] } },
        { name: "Example 2", input: { nums: [0] } },
        { name: "All Duplicates", input: { nums: [2, 2, 2] } },
        { name: "Mixed", input: { nums: [4, 1, 4, 1] } },
    ],
    fields: [
        { key: "nums", label: "nums (ints, 1 to 6)", type: "array", placeholder: "1, 2, 2" },
    ],
    code: [
        "vector<vector<int>> subsetsWithDup(vector<int>& nums) {",
        "    set<vector<int>> uniqueSubsets;",
        "    int bound = 1 << nums.size();",
        "    sort(nums.begin(), nums.end());",
        "    for (int mask = 0; mask < bound; ++mask) {",
        "        vector<int> subset;",
        "        int idx = 0, bits = mask;",
        "        while (bits) {",
        "            if (bits & 1) subset.push_back(nums[idx]);",
        "            ++idx; bits >>= 1;",
        "        }",
        "        uniqueSubsets.insert(subset);",
        "    }",
        "    return vector<vector<int>>(uniqueSubsets.begin(), uniqueSubsets.end());",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 6 || !raw.every((v) => Number.isInteger(v))) {
            throw new Error("nums must contain 1 to 6 integers.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const bound = 1 << nums.length;
        const uniqueSubsets = new Map();
        const steps = [];
        let duplicatesSkipped = 0;

        // Compare numeric vectors, including the shorter-prefix rule of std::set.
        function compare(a, b) {
            for (let i = 0; i < Math.min(a.length, b.length); ++i)
                if (a[i] !== b[i]) return a[i] - b[i];
            return a.length - b.length;
        }
        function emit(line, title, note, badge, mask = null, key = null, duplicate = false) {
            const entries = [...uniqueSubsets.values()].sort(compare).map(v => v.join(","));
            const rows = Math.ceil(entries.length / (entries.length > 24 ? 6 : 4));
            steps.push(frame(line, title, note, { mask, bound, unique: entries.length, duplicatesSkipped },
                { nums, mask, entries, key, duplicate, height: 399 + 33 * Math.max(1, rows) },
                badge, duplicate ? "crimson" : mask === null && !entries.length ? "brass" : "emerald"));
        }
        emit(3, "Sort before enumerating " + bound + " masks", "Read from bit 0 on the left. Equal subsets now have identical value order.", "SORT");
        for (let mask = 0; mask < bound; ++mask) {
            const subset = [];
            let bits = mask, idx = 0;
            while (bits) {
                if (bits & 1) subset.push(nums[idx]);
                ++idx;
                bits >>= 1;
            }
            const key = subset.join(",");
            const duplicate = uniqueSubsets.has(key);
            if (duplicate) ++duplicatesSkipped;
            else uniqueSubsets.set(key, subset);
            emit(11, "Mask " + mask + " selects [" + key + "]",
                duplicate ? "This vector is already present. Leave the set unchanged." : "Insert the new vector in lexicographic order.",
                duplicate ? "DUPLICATE" : "INSERT", mask, key, duplicate);
        }
        emit(13, "Return " + uniqueSubsets.size + " distinct subsets", duplicatesSkipped + " duplicate insertions were skipped.", "COMPLETE");
        Object.assign(steps.at(-1), { result: [...uniqueSubsets.values()].sort(compare), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
