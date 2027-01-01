import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1128. Number of Equivalent Domino Pairs";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 343;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                plot(svg, width, scene);
                drawCard(svg, 16, 329, width - 32, top - 321);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, { freq, a, b }) {
    const x = j => width / 2 + (j - 5) * 34;
    const y = i => 60 + i * 27;
    for (let i = 1; i <= 9; i++) {
        drawPill(svg, x(0), y(i), 26, 22, i, TONES.indigo);
        drawPill(svg, x(i), y(0), 26, 22, i, TONES.indigo);
        for (let j = i; j <= 9; j++) {
            const count = freq[i][j];
            const tone = i === a && j === b ? "brass" : count > 1 ? "emerald" : count ? "teal" : "neutral";
            drawPill(svg, x(j), y(i), 32, 23, count || "·", TONES[tone]);
        }
    }
}

export function trace({ dominoes }) {
    const tiles = JSON.parse(dominoes);
    if (!Array.isArray(tiles) || !tiles.every(t => Array.isArray(t) && t.length === 2 &&
        t.every(x => Number.isInteger(x) && x >= 1 && x <= 9))) throw Error("Use pairs of digits from 1 to 9.");
    const show = playback(), freq = Array.from({ length: 10 }, () => Array(10).fill(0));
    for (const tile of tiles) {
        let [a,b] = tile;
        if (a > b) [a,b] = [b,a];
        freq[a][b]++;
        show("COUNT", "Smaller end selects the row, larger end the column.", () => ({
            scene: { freq, a, b }, rows: [["Tile", [tile.join(" | "), "→", a + " | " + b], ["indigo", "neutral", "brass"]]]
        }));
    }
    let total = 0;
    for (let i = 1; i <= 9; i++) {
        for (let j = i; j <= 9; j++) {
            const count = freq[i][j];
            const pairs = count * (count - 1) / 2;
            total += pairs;
            if (count) show("PAIR", count + " × " + (count - 1) + " / 2 = " + pairs + " new pairs", () => ({
                scene: { freq, a: i, b: j }, rows: [["Pairs", ["+" + pairs, "total " + total], ["brass", "emerald"]]]
            }));
        }
    }
    return show("COMPLETE", "Equivalent domino pairs · " + total, () => ({
        scene: { freq }, rows: [["Pairs", [total], ["emerald"]]]
    }), total);
}

export default {
    id: 1128, title, stageOnly: true,
    subtitle: "Sort each tile’s two ends and count pairs in the upper triangle.",
    fields: [
        { key: "dominoes", type: "text", label: "Dominoes (JSON)", placeholder: "[[1,2],[2,1],[3,4],[5,6]]" }
    ],
    presets: [
        { name: "Rotations", input: { dominoes: "[[1,2],[2,1],[3,4],[5,6]]" } },
        { name: "Triples", input: { dominoes: "[[3,1],[1,3],[1,3],[4,4],[4,4]]" } },
        { name: "Distinct", input: { dominoes: "[[9,1],[2,5],[6,6]]" } }
    ],
    randomInput() {
        return { dominoes: JSON.stringify(Array.from({ length: 8 }, () => [1 + roll(3), 1 + roll(3)])) };
    },
    code: `class Solution {
public:
    int numEquivDominoPairs(vector<vector<int>>& dominoes) {
        // Create a 10x10 frequency matrix to count occurrences of normalized dominoes
        vector<vector<int>> freq(10, vector<int>(10, 0));

        // Normalize each domino so the smaller number comes first and count them
        for (const auto& domino : dominoes) {
            int a = domino[0];
            int b = domino[1];
            if (a > b) swap(a, b);  // Ensure a <= b for normalization
            ++freq[a][b];
        }

        int totalPairs = 0;

        // Count the number of equivalent pairs using nC2 = n*(n-1)/2
        for (int i = 1; i <= 9; ++i) {
            for (int j = i; j <= 9; ++j) {  // Start from i to avoid double-counting
                int count = freq[i][j];
                totalPairs += count * (count - 1) / 2;
            }
        }

        return totalPairs;
    }
};`.split("\n"),
    trace
};
