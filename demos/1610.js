import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1610. Maximum Number of Visible Points";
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
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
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
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1610 Visible points" : title, "indigo");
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

function trace({ points, angle, location }) {
    if (!Number.isInteger(angle) || angle < 0 || angle >= 360 || location.length !== 2)
        throw Error("Use an angle from 0 to 359 and two coordinates.");
    const show = playback(), theta = [];
    let overlap = 0, best = 0, j = 0, i = -1;
    for (const p of typeof points === "string" ? JSON.parse(points) : points) {
        if (p[0] === location[0] && p[1] === location[1]) overlap++;
        else theta.push(Math.atan2(p[1] - location[1], p[0] - location[0]) * 180 / Math.PI);
    }
    theta.sort((a, b) => a - b);
    const n = theta.length;
    function build() {
        const rows = [];
        for (let start = 0; start < theta.length; start += n) {
            const part = theta.slice(start, start + n);
            rows.push([start ? "+360" : "Degrees", part.map(v => +v.toFixed(2)),
                part.map((_, k) => start + k === i ? "brass" :
                    start + k >= j && start + k < i ? "teal" : "neutral")]);
        }
        return [...rows, ["View", [angle + " deg", "size " + (i - j + 1)]],
            ["Best", [best, "+" + overlap + " here", best + overlap], ["teal", "indigo", "emerald"]]];
    }
    show("SORT", "Set aside points at the observer.", build);
    for (let k = 0; k < n; k++) theta.push(theta[k] + 360);
    while (i + 1 < theta.length) {
        i++;
        const old = j;
        while (theta[i] - theta[j] > angle) j++;
        best = Math.max(best, i - j + 1);
        show("WINDOW", "Drop " + (j - old) + " bearings. Keep both endpoints.", build);
    }
    return show("COMPLETE", "Visible points = " + (best + overlap), build, best + overlap);
}

export default {
    id: 1610, title, stageOnly: true,
    subtitle: "Sort bearings and repeat them one turn later to scan across the angle boundary.",
    fields: [
        {"key":"points","type":"text","label":"Points (JSON)","placeholder":"[[0,1],[0,3],[2,2],[4,2]]"},
        {"key":"angle","type":"number","label":"View in degrees","placeholder":"60"},
        {"key":"location","type":"array","label":"Location","placeholder":"2,2"}
    ],
    presets: [
        {"name":"Across west","input":{"points":"[[0,1],[0,3],[2,2],[4,2]]","angle":60,"location":[2,2]}},
        {"name":"Inclusive endpoints","input":{"points":"[[2,1],[2,2],[1,2],[2,1]]","angle":90,"location":[1,1]}},
        {"name":"All overlap","input":{"points":"[[1,1],[1,1]]","angle":0,"location":[1,1]}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 6 }, () => [roll(7), roll(7)])),
            angle: 30 * (1 + roll(6)), location: [3, 3] };
    },
    code: `class Solution {
public:
    int visiblePoints(vector<vector<int>>& points, int angle, vector<int>& location) {
        vector<double> theta;
        int ans = 0;
        int overlap = 0;

        for (auto& p : points)
        {
            if (p[0] == location[0] && p[1] == location[1])
                ++ overlap;
            else
                theta.push_back(atan2(p[1] - location[1], p[0] - location[0]) * 180 / M_PI);
        }

        sort(begin(theta), end(theta));
        int n = size(theta);
        int j = 0;

        for (int i = 0; i < n; ++i)
            theta.push_back(theta[i] + 360);

        for (int i = 0; i < size(theta); ++i)
        {
            while (theta[i] - theta[j] > angle)
                ++ j;

            ans = max(ans, i - j + 1);
        }

        return ans + overlap;
    }
};`.split("\n"),
    trace
};
