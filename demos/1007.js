import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1007. Minimum Domino Rotations For Equal Row";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + chart.height;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, chart);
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

function plot(svg, width, { tiles }) {
    const pitch = Math.min(82, (width - 60) / tiles.length);
    tiles.forEach(({ faces, current, color }, i) => {
        const x = width / 2 + (i - (tiles.length - 1) / 2) * pitch;
        const tone = TONES[color];
        drawCard(svg, x - 24, 82, 48, 90, current ? TONES.brass.fg : tone.border, current ? 3 : 1, tone.fill, 8);
        faces.forEach((v, j) => drawPill(svg, x, 106 + j * 42, 34, 32, v, { ...tone, fontSize: 16 }));
    });
}

function trace({ tops, bottoms }) {
    if (!tops.length || tops.length !== bottoms.length || ![...tops, ...bottoms].every(v => Number.isInteger(v) && v >= 1 && v <= 6))
        throw Error("Use equal rows with values from 1 to 6.");
    const show = playback(), scores = [];
    function count(row, other, target) {
        let turns = 0;
        const side = row === tops ? "Top" : "Bottom";
        for (let i = 0; i < row.length; i++) {
            const keep = row[i] === target, fail = !keep && other[i] !== target;
            if (!keep && !fail) turns++;
            show(side + " → " + target, fail ? "Neither face matches at tile " + i + "." :
                (keep ? "Keep" : "Rotate") + " tile " + i + ". Turns so far · " + turns, () => {
                const start = Math.max(0, Math.min(i - 2, row.length - 6));
                return { chart: { height: 112, tiles: tops.slice(start, start + 6).map((v, j) => {
                    const p = start + j;
                    return { faces: [v, bottoms[p]], current: p === i, color: p > i ? "neutral" :
                        row[p] === target ? "teal" : other[p] === target ? "brass" : "crimson" };
                }) }, rows: [["Turns", [turns], ["teal"]], ["Trials", scores]] };
            });
            if (fail) return Infinity;
        }
        return turns;
    }
    let best = Infinity;
    for (const row of [tops, bottoms]) {
        for (const target of [tops[0], bottoms[0]]) {
            const cost = count(row, row === tops ? bottoms : tops, target);
            scores.push((row === tops ? "T" : "B") + target + " · " + (cost === Infinity ? "×" : cost));
            best = Math.min(best, cost);
        }
    }
    const result = best === Infinity ? -1 : best;
    return show("COMPLETE", result < 0 ? "All four trials failed. Return −1." : "Fewest rotations · " + result,
        () => ({ chart: { height: 0, tiles: [] }, rows: [["Trials", scores], ["Minimum", [result], ["emerald"]]] }), result);
}

export default {
    id: 1007, title, stageOnly: true,
    subtitle: "Test both faces of the first tile as targets for each row.",
    fields: [
        { key: "tops", type: "array", label: "Top row", placeholder: "2,1,2,4,2,2" },
        { key: "bottoms", type: "array", label: "Bottom row", placeholder: "5,2,6,2,3,2" }
    ],
    presets: [
        { name: "Two turns", input: { tops: [2,1,2,4,2,2], bottoms: [5,2,6,2,3,2] } },
        { name: "Impossible", input: { tops: [3,5,1,2,3], bottoms: [3,6,3,3,4] } },
        { name: "Already equal", input: { tops: [1,2,3], bottoms: [4,4,4] } }
    ],
    randomInput() {
        const target = 1 + roll(6);
        const tiles = Array.from({ length: 6 }, () => {
            const v = 1 + roll(6);
            return roll(2) ? [v, target] : [target, v];
        });
        return { tops: tiles.map(t => t[0]), bottoms: tiles.map(t => t[1]) };
    },
    code: `class Solution {
public:
    // Helper function that returns the number of rotations needed to make all elements
    // in v1 equal to target, using elements from v2. Returns INT_MAX if impossible.
    int countRotations(const vector<int>& v1, const vector<int>& v2, int target)
    {
        int rotations = 0;

        for (int i = 0; i < v1.size(); ++i)
        {
            if (v1[i] == target)
            {
                // No rotation needed
                continue;
            }
            else if (v2[i] == target)
            {
                // Rotation needed to bring v2[i] to v1[i]
                ++rotations;
            }
            else
            {
                // Neither v1[i] nor v2[i] matches target → impossible
                return INT_MAX;
            }
        }

        return rotations;
    }

    int minDominoRotations(vector<int>& tops, vector<int>& bottoms)
    {
        int result = INT_MAX;

        // Try making all top or bottom values equal to tops[0] or bottoms[0]
        result = min(result, countRotations(tops, bottoms, tops[0]));
        result = min(result, countRotations(tops, bottoms, bottoms[0]));
        result = min(result, countRotations(bottoms, tops, tops[0]));
        result = min(result, countRotations(bottoms, tops, bottoms[0]));

        // If all attempts failed (result is still INT_MAX), return -1
        return result == INT_MAX ? -1 : result;
    }
};`.split("\n"),
    trace
};
