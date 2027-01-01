import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1036. Escape a Large Maze";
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

function plot(svg, width, { walls, from, to, trail }) {
    const [cx,cy] = trail.at(-1) ?? from;
    const left = Math.min(999989, Math.max(0,cx-5)), bottom = Math.min(999994, Math.max(0,cy-2));
    const p = Math.min(34,(width-58)/11);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) {
        const x = left+i, y = bottom+j;
        const here = ([a,b]) => a === x && b === y;
        const tone = walls.some(here) ? TONES.crimson : here(to) ? TONES.emerald :
            here(from) ? TONES.indigo : here([cx,cy]) ? TONES.brass : trail.some(here) ? TONES.teal : TONES.neutral;
        const px = width/2 + (i-5)*p, py = 173 + (2.5-j)*p;
        drawCard(svg, px-p*.44, py-p*.44, p*.88, p*.88, tone.border, 1, tone.fill, 5);
        const label = here(from) ? "A" : here(to) ? "B" : walls.some(here) ? "×" : here([cx,cy]) ? "●" : "";
        if (label) svg.appendChild(svgEl("text", { x:px, y:py+5, fill:tone.fg, "text-anchor":"middle" }, label));
    }
}

function trace({ blocked, source, target }) {
    const walls = JSON.parse(blocked), show = playback(), limit = 1000000;
    if (!Array.isArray(walls) || walls.length > 20 || ![...walls,source,target].every(p =>
        Array.isArray(p) && p.length === 2 && p.every(x => Number.isInteger(x) && x >= 0 && x < limit)))
        throw Error("Use valid coordinate pairs and at most 20 walls.");
    const key = ([x,y]) => x * limit + y;
    const blockedSet = new Set(walls.map(key));
    let state;
    function dfs(from, to, phase) {
        const visited = new Set(), stack = [from], trail = [];
        state = { walls, from, to, trail };
        while (stack.length) {
            const point = stack.pop(), [x,y] = point, id = key(point);
            if (x < 0 || y < 0 || x >= limit || y >= limit || blockedSet.has(id) || visited.has(id)) continue;
            visited.add(id);
            trail.push(point);
            if (trail.length > 66) trail.shift();
            const count = visited.size, reached = id === key(to);
            if (count <= 8 || !(count & (count-1)) || reached || count > 20000)
                show(phase, reached ? "Reached B." : count > 20000 ? "Over 20,000 visits · escaped." :
                    "From A · visit (" + point + ")", "Visited " + count, () => state);
            if (count > 20000 || reached) return true;
            // Push in reverse so the next pop follows the C++ direction order.
            stack.push([x,y+1], [x-1,y], [x,y-1], [x+1,y]);
        }
        return false;
    }
    const ok = dfs(source,target,"FROM SOURCE") && dfs(target,source,"FROM TARGET");
    return show("COMPLETE", ok ? "Both searches succeeded." : "The search exhausted the enclosed area.", String(ok), () => state, ok);
}

export default {
    id: 1036, title, stageOnly: true,
    subtitle: "Search from each end until reaching the other end or visiting over 20,000 cells.",
    fields: [
        {"key":"blocked","type":"text","label":"Blocked cells (JSON)","placeholder":"[[0,1],[1,0]]"},
        {"key":"source","type":"array","label":"Source","placeholder":"0,0"},
        {"key":"target","type":"array","label":"Target","placeholder":"3,3"}
    ],
    presets: [
        {"name":"Trapped source","input":{"blocked":"[[0,1],[1,0]]","source":[0,0],"target":[3,3]}},
        {"name":"Open plane","input":{"blocked":"[]","source":[1,1],"target":[6,1]}},
        {"name":"Trapped target","input":{"blocked":"[[0,1],[1,0]]","source":[4,3],"target":[0,0]}}
    ],
    randomInput() {
        const x = 2 + roll(6);
        return { blocked: JSON.stringify([[1,0],[0,1+roll(3)]]), source: [0,0], target: [x,roll(6)] };
    },
    code: `class Solution {
    int ub = 1e6;
    int d[5] = {1, 0, -1, 0, 1};

    bool dfs(int x, int y, vector<int>& t, unordered_set<long long>& b, unordered_set<long long>& visited)
        {
            if (! (0 <= x && x < ub && 0 <= y && y < ub)
                || b.count((long long)x << 32 | y)
                || visited.count((long long)x << 32 | y) )
                return false;

            visited.insert((long long)x << 32 | y);

            if (size(visited) > 20000 || (x == t[0] && y == t[1]))
                return true;

            for (int k = 0; k < 4; ++k)
                if (dfs(x + d[k], y + d[k + 1], t, b, visited))
                    return true;

            return false;
        };

public:
    bool isEscapePossible(vector<vector<int>>& blocked, vector<int>& source, vector<int>& target) {
        unordered_set<long long> visited_s, visited_t;
        unordered_set<long long> b;

        for (auto& x : blocked)
            b.insert(((long long)x[0] << 32) | x[1]);

        return dfs(source[0], source[1], target, b, visited_s) && dfs(target[0], target[1], source, b, visited_t);
    }
};`.split("\n"),
    trace
};
