import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1039. Minimum Score Triangulation of Polygon";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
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
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

function plot(svg, width, { values, triangles, final }) {
    const n = values.length;
    const points = values.map((_,i) => {
        const angle = 2*Math.PI*i/n;
        return [width/2+Math.sin(angle)*Math.min(168,width*.33), 173-Math.cos(angle)*86];
    });
    function polygon(coords,tone) {
        svg.appendChild(svgEl("polygon", { points:coords.join(" "), fill:tone.fill, stroke:tone.border, "stroke-width":2 }));
    }
    polygon(points,TONES.neutral);
    triangles.forEach((ids,i) => polygon(ids.map(k => points[k]), final ? i%2 ? TONES.indigo : TONES.teal : TONES.brass));
    points.forEach(([x,y],i) => {
        const active = !final && triangles[0].includes(i);
        if (n <= 14 || active) pill(svg,x,y,42,values[i],active ? "brass" : "neutral");
    });
}

function trace({ values }) {
    const n = values.length, show = playback();
    if (n < 3 || !values.every(v => Number.isInteger(v) && v > 0)) throw Error("Use at least three positive integers.");
    const dp = Array.from({ length:n }, () => Array(n).fill(0));
    const split = Array.from({ length:n }, () => []);
    for (let i = n-1; i >= 0; i--) {
        for (let j = i+1; j < n; j++) {
            for (let k = i+1; k < j; k++) {
                const product = values[i]*values[j]*values[k];
                const cost = dp[i][k] + product + dp[k][j];
                if (!dp[i][j] || cost < dp[i][j]) {
                    dp[i][j] = cost;
                    split[i][j] = k;
                }
                show("SPLIT AT " + k, dp[i][k] + " + " + product + " + " + dp[k][j] + " = " + cost,
                    "dp[" + i + "," + j + "] " + dp[i][j], () => ({ values, triangles:[[i,k,j]] }));
            }
        }
    }
    const triangles = [];
    function collect(i,j) {
        if (j-i < 2) return;
        const k = split[i][j];
        triangles.push([i,k,j]);
        collect(i,k);
        collect(k,j);
    }
    collect(0,n-1);
    const score = dp[0][n-1];
    return show("COMPLETE", "Minimum score · " + score, triangles.length + " triangles", () => ({ values, triangles, final:true }), score);
}

export default {
    id: 1039, title, stageOnly: true,
    subtitle: "Try every split of each interval, then draw the minimum-score triangles.",
    fields: [
        {"key":"values","type":"array","label":"Clockwise vertex values","placeholder":"3,7,4,5"}
    ],
    presets: [
        {"name":"Quadrilateral","input":{"values":[3,7,4,5]}},
        {"name":"Hexagon","input":{"values":[1,3,1,4,1,5]}},
        {"name":"Triangle","input":{"values":[1,2,3]}}
    ],
    randomInput() {
        return { values: Array.from({ length: 4+roll(4) }, () => 1+roll(8)) };
    },
    code: `class Solution {
public:
    int minScoreTriangulation(vector<int>& values) {
        int n = size(values);
        vector<vector<int>> dp(n, vector<int>(n));

        for (int i = n - 1; i >= 0; --i)
            for (int j = i + 1; j < n; ++j)
                for (int k = i + 1; k < j; ++k)
                {
                    if (dp[i][j])
                    {
                        dp[i][j] = min(dp[i][j],
                            dp[i][k] + values[i] * values[j] * values[k] + dp[k][j]);
                    }
                    else
                    {
                        dp[i][j] = dp[i][k] + values[i] * values[j] * values[k] + dp[k][j];
                    }
                }

        return dp[0][n - 1];
    }
};`.split("\n"),
    trace
};
