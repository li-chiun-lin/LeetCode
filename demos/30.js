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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ s, wordLen, left, right, offset, matched, counts, result, bad, hit }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(46, 802 / Math.max(1, s.length));
    const x = i => 460 + (i - (s.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 164);
    if (!s.length) label(460, 130, "∅", 100);
    s.split("").forEach((c, i) => {
        const current = i >= right && i < right + wordLen;
        const tone = hit && i >= left && i < right + wordLen ? "emerald" :
            current ? bad ? "crimson" : "brass" : i >= left && i < right ? "teal" : "neutral";
        tile(x(i), 123, dx - 2, 38, c, tone, 16);
        label(x(i), 174, i, dx, P.textMuted, 11);
        if (i >= offset && (i - offset) % wordLen === 0 && i + wordLen <= s.length) {
            drawCard(svg, x(i) - dx / 2 + 2, 151, dx * wordLen - 4, 4, P.indigo, 0, P.indigo, 2);
        }
    });
    if (right < s.length) pill(x(right), 81, 58, "right");
    if (left < s.length) pill(x(left), 201, 54, "left", "teal");
    const stride = 864 / counts.length;
    counts.forEach(([word, have, need], i) => {
        const cx = 28 + (i + 0.5) * stride;
        const tone = have > need ? "crimson" : have === need ? "emerald" : "indigo";
        tile(cx, 254, stride - 10, 40, word.length > 36 ? word.slice(0, 35) + "…" : word, tone);
        label(cx, 293, `${have} / ${need}`, stride - 12, TONES[tone].fg);
    });
    metrics(350, [["offset", offset], ["matched", matched, "brass"], ["starts found", result.length, "emerald"]]);
    for (let i = 0; i < result.length; i += 18) {
        label(460, 405 + 26 * (i / 18), result.slice(i, i + 18).join("  ·  "), 810, P.emerald, 14);
    }
}

export default {
    stageOnly: true,
    id: 30,
    title: "30. Substring with Concatenation of All Words",
    subtitle:
        "Slides a word-aligned window (`wordLen` stride) for each `offset` $\\in [0, \\text{wordLen})$, querying `unordered_map` `targetFreq.find(rightWord)` in $O(1)$ average time.",
    presets: [
        { name: "Example 1", input: { s: "barfoothefoobarman", words: ["foo", "bar"] } },
        { name: "Example 2", input: { s: "wordgoodgoodgoodbestword", words: ["word", "good", "best", "word"] } },
        { name: "Example 3", input: { s: "barfoofoobarthefoobarman", words: ["bar", "foo", "the"] } },
        { name: "Duplicate Words", input: { s: "foofoofoobar", words: ["foo", "foo", "bar"] } },
    ],
    fields: [
        { key: "s", label: "s (up to 36 chars)", type: "text", placeholder: "barfoothefoobarman" },
        { key: "words", label: "words (comma-separated equal-length words)", type: "array", placeholder: "foo, bar" },
    ],
    code: [
        "void slideWindow(const string &s, int left, int wordLen, int wordCount,",
        "                 const unordered_map<string, int>& targetFreq, vector<int>& result) {",
        "    unordered_map<string, int> windowFreq;",
        "    int matched = 0; bool hasExcess = false;",
        "    int strLen = s.size(), windowLen = wordLen * wordCount;",
        "    for (int right = left; right + wordLen <= strLen; right += wordLen) {",
        "        string rightWord = s.substr(right, wordLen);",
        "        auto it = targetFreq.find(rightWord);",
        "        if (it != targetFreq.end()) {",
        "            while (right - left == windowLen || hasExcess) {",
        "                string leftWord = s.substr(left, wordLen);",
        "                left += wordLen;",
        "                if (--windowFreq[leftWord] >= targetFreq.at(leftWord)) hasExcess = false;",
        "                else --matched;",
        "            }",
        "            if (++windowFreq[rightWord] <= it->second) ++matched;",
        "            else hasExcess = true;",
        "            if (matched == wordCount && !hasExcess) result.push_back(left);",
        "        } else {",
        "            windowFreq.clear(); matched = 0; hasExcess = false; left = right + wordLen;",
        "        }",
        "    }",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const rawWords = Array.isArray(input?.words) ? input.words.map((w) => String(w)) : [];
        if (s.length > 36) {
            throw new Error("s must be at most 36 characters.");
        }
        if (rawWords.length < 1 || rawWords.length > 6) {
            throw new Error("words must contain 1 to 6 words.");
        }
        const wordLen = rawWords[0].length;
        if (wordLen === 0 || rawWords.some((w) => w.length !== wordLen)) {
            throw new Error("All words must be non-empty and of equal length.");
        }

        const wordCount = rawWords.length;
        const windowLen = wordLen * wordCount;
        const strLen = s.length;
        const steps = [], result = [];
        const target = new Map();
        for (const word of rawWords) target.set(word, (target.get(word) ?? 0) + 1);
        let offset = 0, left = 0, matched = 0, hasExcess = false;
        const freq = new Map();
        function emit(right, title, note, badge) {
            const counts = [...target].map(([w, n]) => [w, freq.get(w) ?? 0, n]);
            const hit = badge === "FOUND", bad = badge === "RESET";
            const vars = { offset, left, right, matched, hasExcess, result: `[${result.join(", ")}]` };
            steps.push(frame(title, note, vars, { height: 486 + 26 * Math.ceil(result.length / 18), s, wordLen, left, right, offset, matched, counts, result: [...result], hit, bad },
                badge, hit || badge === "RETURN" ? "emerald" : bad ? "crimson" : "brass"));
        }
        if (strLen < windowLen) {
            emit(strLen, "Return an empty list", `The words need ${windowLen} characters. Only ${strLen} are available.`, "RETURN");
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        for (; offset < wordLen; ++offset) {
            left = offset;
            freq.clear();
            matched = 0;
            hasExcess = false;
            for (let right = offset; right + wordLen <= strLen; right += wordLen) {
                const word = s.slice(right, right + wordLen);
                if (!target.has(word)) {
                    freq.clear();
                    matched = 0;
                    hasExcess = false;
                    left = right + wordLen;
                    emit(right, "Clear the window", "This block is outside the dictionary. Restart after it.", "RESET");
                    continue;
                }
                while (right - left === windowLen || hasExcess) {
                    const old = s.slice(left, left + wordLen);
                    left += wordLen;
                    freq.set(old, freq.get(old) - 1);
                    if (freq.get(old) >= target.get(old)) hasExcess = false;
                    else --matched;
                    emit(right, "Release the leftmost word", "Shrink a full or overfilled window before adding the gold block.", "SHRINK");
                }
                freq.set(word, (freq.get(word) ?? 0) + 1);
                if (freq.get(word) <= target.get(word)) ++matched;
                else hasExcess = true;
                if (matched === wordCount && !hasExcess) {
                    result.push(left);
                    emit(right, `Record start ${left}`, "Every frequency equals its required count.", "FOUND");
                } else {
                    emit(right, `Read the word at ${right}`, hasExcess ? "One extra copy must leave before the next valid word." :
                        "Compare each window count with the required count below its word.", "EXTEND");
                }
            }
        }
        offset = wordLen - 1;
        left = strLen;
        matched = 0;
        hasExcess = false;
        freq.clear();
        emit(strLen, `Return ${result.length} starting indices`, "All word alignments have been scanned.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
