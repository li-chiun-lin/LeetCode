import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "916. Word Subsets";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function parse(value) {
    const words = Array.isArray(value) ? value : JSON.parse(value);
    if (!Array.isArray(words) || words.some(w => typeof w !== "string" || !/^[a-z]+$/.test(w)))
        throw Error("Use a JSON array of lowercase words.");
    return words;
}

function trace({ words1, words2 }) {
    const show = playback(), need = Array(26).fill(0), result = [];
    let required = 0, word, freq, mask;
    function count(w) {
        word = w;
        freq = Array(26).fill(0);
        mask = 0;
        for (const ch of word) {
            const i = ch.charCodeAt(0) - 97;
            freq[i]++;
            mask |= 1 << i;
        }
    }
    function build() {
        const ids = need.map((_, i) => i).filter(i => need[i]);
        return { rows: [
            ["Word", [word, "0x" + mask.toString(16)], ["brass", "neutral"], 100],
            ["Letter", ids.map(i => String.fromCharCode(97 + i))],
            ["Required", ids.map(i => need[i]), ids.map(() => "indigo")],
            ["In word", ids.map(i => freq[i]), ids.map(i => freq[i] >= need[i] ? "teal" : "crimson")],
            ["Matches", result.slice(-6), result.slice(-6).map(() => "emerald"), 100]
        ] };
    }
    for (const w of parse(words2)) {
        count(w);
        for (let i = 0; i < 26; i++) {
            need[i] = Math.max(need[i], freq[i]);
            if (need[i]) required |= 1 << i;
        }
        show("COMBINE", "Keep each maximum · required mask 0x" + required.toString(16), build);
    }
    for (const w of new Set(parse(words1))) {
        count(w);
        if ((mask & required) !== required) {
            show("MASK MISS", "A required letter is absent · skip " + w + ".", build);
            continue;
        }
        const missing = need.findIndex((v, i) => freq[i] < v);
        if (missing >= 0) {
            show("TOO FEW", "Need " + need[missing] + " copies of " + String.fromCharCode(97 + missing) + ".", build);
        } else {
            result.push(w);
            show("ACCEPT", w + " meets every required count.", build);
        }
    }
    return show("COMPLETE", result.length + " distinct universal words.", build, result);
}

export default {
    id: 916, title, stageOnly: true,
    subtitle: "Combine maximum letter counts. Check the required bits before checking multiplicities.",
    fields: [
        {"key":"words1","type":"text","label":"Candidates (JSON)","placeholder":"[\"amazon\",\"apple\",\"facebook\",\"google\",\"leetcode\"]"},
        {"key":"words2","type":"text","label":"Requirements (JSON)","placeholder":"[\"e\",\"o\"]"}
    ],
    presets: [
        {"name":"Two letters","input":{"words1":"[\"amazon\",\"apple\",\"facebook\",\"google\",\"leetcode\"]","words2":"[\"e\",\"o\"]"}},
        {"name":"Repeated letters","input":{"words1":"[\"book\",\"cook\",\"brook\",\"box\"]","words2":"[\"oo\",\"b\"]"}},
        {"name":"Overlapping needs","input":{"words1":"[\"cab\",\"bag\",\"crab\"]","words2":"[\"ab\",\"ac\"]"}}
    ],
    randomInput() {
        const word = n => Array.from({ length: n }, () => "abc"[roll(3)]).join("");
        return { words1: JSON.stringify([...new Set(Array.from({ length: 6 }, () => word(5)))]),
            words2: JSON.stringify([word(2), word(2)]) };
    },
    code: `class Solution\x20
{
public:
    vector<string> wordSubsets(vector<string>& words1, vector<string>& words2)\x20
    {
        // Store the maximum frequency of each character across all words in words2
        unordered_map<char, int> maxCharFreq;
        int requiredSignature = 0; // Bitmask to track required character types
        vector<string> result; // To store the resulting universal words

        // Step 1: Build the maxCharFreq map and calculate the requiredSignature
        for (const string& word : words2)\x20
        {
            unordered_map<char, int> charFreq;
            for (char c : word)\x20
            {
                ++charFreq[c];
            }

            // Update the global max frequency for each character
            for (char c = 'a'; c <= 'z'; ++c)\x20
            {
                maxCharFreq[c] = max(maxCharFreq[c], charFreq[c]);
                if (maxCharFreq[c] > 0)\x20
                {
                    requiredSignature |= 1 << (c - 'a'); // Mark character in the bitmask
                }
            }
        }

        // Step 2: Check each word in words1 for the universal subset condition
        unordered_set<string> uniqueWords(begin(words1), end(words1)); // Handle duplicate words
        for (const string& word : uniqueWords)\x20
        {
            unordered_map<char, int> charFreq;
            int wordSignature = 0; // Bitmask to track character types in the current word

            // Calculate character frequencies and build the word's signature
            for (char c : word)\x20
            {
                ++charFreq[c];
                wordSignature |= 1 << (c - 'a');
            }

            // Check if the word contains all required character types
            if ((wordSignature & requiredSignature) != requiredSignature)\x20
            {
                continue; // Skip if the word doesn't match the required signature
            }

            // Verify if the word satisfies the frequency condition for each character
            bool isUniversal = true;
            for (const auto& [c, freq] : maxCharFreq)\x20
            {
                if (charFreq[c] < freq)\x20
                {
                    isUniversal = false;
                    break;
                }
            }

            // If the word is universal, add it to the result
            if (isUniversal)\x20
            {
                result.push_back(word);
            }
        }

        return result;
    }
};`.split("\n"),
    trace
};
