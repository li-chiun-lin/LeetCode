import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, svgEl, drawCard } from "../site/atelier_svg.js";

const title = "1222. Queens That Can Attack the King";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 490;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, pill, { occupied, king, hits, ray }) {
    const size = 44;
    for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 8; j++) {
            const key = i + "," + j;
            const piece = key === king ? "K" : occupied.has(key) ? "Q" : "";
            const tone = key === king ? TONES.brass : hits.includes(key) ? TONES.crimson
                : ray.includes(key) ? TONES.teal : (i + j) % 2 ? TONES.indigo : TONES.neutral;
            const x = width / 2 + (j - 3.5) * size, y = 88 + i * size;
            drawCard(svg, x - 21, y - 21, 42, 42, tone.border, 1, tone.fill, 5);
            if (piece) svg.appendChild(svgEl("text", { x, y: y + 8, "text-anchor": "middle",
                "font-size": 24, "font-weight": 700, fill: tone.fg }, piece));
        }
    }
    pill(102, 33, 166, "Attackers " + hits.length, "crimson");
}

function trace({ queens, king }) {
    const pieces = JSON.parse(queens);
    const valid = p => Array.isArray(p) && p.length === 2 && p.every(x => Number.isInteger(x) && x >= 0 && x < 8);
    if (!Array.isArray(pieces) || !pieces.every(valid) || !valid(king)) throw Error("Use row and column pairs from 0 to 7.");
    const occupied = new Set(pieces.map(String)), hits = [], show = playback();
    const state = ray => ({ occupied, king: String(king), hits: hits.map(String), ray });
    for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
            if (!di && !dj) continue;
            const ray = [];
            let i = king[0] + di, j = king[1] + dj;
            while (i >= 0 && j >= 0 && i < 8 && j < 8) {
                const key = i + "," + j;
                ray.push(key);
                if (occupied.has(key)) {
                    hits.push([i, j]);
                    show("ATTACK", "First queen at (" + key + ") · stop here.", () => state(ray));
                    break;
                }
                show("SCAN", "Empty square (" + key + ") · keep going.", () => state(ray));
                i += di;
                j += dj;
            }
        }
    }
    return show("COMPLETE", "Queens attacking the king · " + hits.length, () => state([]), hits);
}

export default {
    id: 1222, title, stageOnly: true,
    subtitle: "Scan outward from the king. Only the first queen on each ray can attack.",
    fields: [
        {"key":"queens","type":"text","label":"Queen coordinates (JSON)","placeholder":"[[0,1],[1,0],[4,0],[0,4],[3,3],[2,4]]"},
        {"key":"king","type":"array","label":"King row and column","placeholder":"0,0"}
    ],
    presets: [
        {"name":"Corner","input":{"queens":"[[0,1],[1,0],[4,0],[0,4],[3,3],[2,4]]","king":[0,0]}},
        {"name":"Blocked","input":{"queens":"[[0,0],[1,1],[5,5],[6,6]]","king":[3,3]}},
        {"name":"Safe","input":{"queens":"[[0,1],[7,2]]","king":[4,4]}}
    ],
    randomInput() {
        const squares = new Set();
        const count = 6 + roll(10);
        while (squares.size < count) squares.add(roll(64));
        const [king, ...queens] = Array.from(squares, v => [v >> 3, v % 8]);
        return { king, queens: JSON.stringify(queens) };
    },
    code: `class Solution {
public:
    vector<vector<int>> queensAttacktheKing(vector<vector<int>>& queens, vector<int>& king) {
        vector<vector<int>> ret;
        map<pair<int, int>, bool> qq;

        for (auto &q : queens)
            qq[{q[0], q[1]}] = true;

        for (int di = -1; di <= 1; ++di)
            for (int dj = -1; dj <= 1; ++dj)
            {
                if (di == 0 && dj == 0)
                    continue;

                int i = king[0] + di;
                int j = king[1] + dj;

                while (0 <= i && 0 <= j && i < 8 && j < 8)
                {
                    if (qq[{i, j}])
                    {
                        ret.push_back({i, j});
                        break;
                    }

                    i += di;
                    j += dj;
                }
            }

        return ret;
    }
};`.split("\n"),
    trace
};
