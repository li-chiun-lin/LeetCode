import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1620. Coordinate With Maximum Network Quality";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = cells.length === 7 ? 7 : Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1620 Signal quality" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ towers, radius }) {
    if (typeof towers === "string") towers = JSON.parse(towers);
    if (!Number.isInteger(radius) || radius < 0 || radius > 50) throw Error("Use radius 0 to 50.");
    const show = playback(), quality = new Map();
    let best = [0, 0], peak = 0, focus = [0, 0], scanning = false;
    const build = () => {
        const [cx, cy] = focus;
        const xs = Array.from({ length: 7 }, (_, i) => cx + i - 3);
        const rows = [["x", xs, xs.map(x => x === cx ? "brass" : "neutral")]];
        for (let y = cy + 3; y >= cy - 3; y--) {
            const cells = xs.map(x => quality.get(x + "," + y) ?? "-");
            rows.push(["y=" + y, cells, xs.map((x, i) =>
                x === cx && y === cy ? "brass" : scanning && x === best[0] && y === best[1] ? "emerald" :
                    cells[i] > 0 ? "teal" : "neutral")]);
        }
        if (scanning) rows.push(["Best", ["[" + best + "]", "Q=" + peak], ["emerald", "teal"]]);
        return rows;
    };
    for (const [x, y, q] of towers) {
        focus = [x, y];
        for (let i = -radius; i <= radius; i++) {
            for (let j = -radius; j <= radius; j++) {
                const d2 = i * i + j * j;
                if (d2 > radius * radius) continue;
                const key = (x + i) + "," + (y + j);
                quality.set(key, Math.trunc((quality.get(key) || 0) + q / (1 + Math.sqrt(d2))));
            }
        }
        show("TOWER", "Add tower [" + focus + "] with strength " + q + ".", build);
    }
    scanning = true;
    const coords = [...quality.keys()].map(key => key.split(",").map(Number));
    coords.sort(([x, y], [u, v]) => x - u || y - v);
    for (const point of coords) {
        const q = quality.get(point.join(","));
        if (q < peak) continue;
        focus = point;
        if (q > peak) {
            peak = q;
            best = point;
            show("NEW PEAK", "Quality rises to " + q + " at [" + point + "].", build);
        } else if (q) show("TIE", "Keep the earlier coordinate.", build);
    }
    focus = best;
    return show("COMPLETE", "Best coordinate = [" + best + "]", build, best);
}

export default {
    id: 1620, title, stageOnly: true,
    subtitle: "Accumulate integer signal within each disk. Scan by x then y and keep the first maximum.",
    fields: [
        {"key":"towers","type":"text","label":"Towers [x,y,q] (JSON)","placeholder":"[[1,2,5],[2,1,7],[3,1,9]]"},
        {"key":"radius","type":"number","label":"Radius","placeholder":"2"}
    ],
    presets: [
        {"name":"Overlapping disks","input":{"towers":"[[1,2,5],[2,1,7],[3,1,9]]","radius":2}},
        {"name":"Equal peaks","input":{"towers":"[[4,2,8],[1,1,8]]","radius":1}},
        {"name":"Zero quality","input":{"towers":"[[2,3,0]]","radius":2}}
    ],
    randomInput() {
        return { towers: JSON.stringify(Array.from({ length: 3 }, () => [roll(4), roll(4), 1 + roll(12)])),
            radius: 1 + roll(2) };
    },
    code: `class Solution {
public:
    vector<int> bestCoordinate(vector<vector<int>>& towers, int radius) {
        map<pair<int, int>, int> quality;
        int r2 = radius * radius;

        // for each tower
        for (auto &t : towers)
        {
            // for every coordinate within radius,
            for (int i = -radius; i <= radius; ++i)
                for (int j = -radius; j <= radius; ++j)
                {
                    int d2 = pow(i, 2) + pow(j, 2);

                    if (d2 > r2)
                        continue;

                    // accumulate the quallity.
                    quality[{t[0] + i, t[1] + j}] += t[2] / (1.0 + sqrt(d2));
                }
        }

        int iii = 0;
        int jjj = 0;
        int qqq = 0;

        for (auto &p : quality)
        {
            if (qqq < p.second)
            {
                qqq = p.second;
                iii = p.first.first;
                jjj = p.first.second;
            }
            // since the map is internally sorted, we don't have to worry about the 'lexicographically minimum'
        }

        return {iii, jjj};
    }
};`.split("\n"),
    trace
};
