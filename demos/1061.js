import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1061. Lexicographically Smallest Equivalent String";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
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

export function trace({ s1, s2, baseStr }) {
    if (s1.length !== s2.length) throw Error("Use equal length strings.");
    const show = playback(), graph = new Map(), visited = new Set(), rep = new Map();
    const alphabet = "abcdefghijklmnopqrstuvwxyz";
    for (const c of alphabet) graph.set(c, new Set());
    for (let i = 0; i < s1.length; ++i) {
        graph.get(s1[i]).add(s2[i]);
        graph.get(s2[i]).add(s1[i]);
    }
    show("LINK", "Each aligned pair creates a two-way edge.", () => [
        ["Pairs", [...s1.slice(0, 10)].map((c, i) => c + " ↔ " + s2[i])], ["Base", [...baseStr.slice(0, 12)]]
    ]);
    for (const c of alphabet) {
        if (visited.has(c)) continue;
        const queue = [c], component = new Set([c]);
        visited.add(c);
        for (let i = 0; i < queue.length; ++i) {
            const u = queue[i];
            for (const v of [...graph.get(u)].sort()) {
                if (visited.has(v)) continue;
                visited.add(v);
                component.add(v);
                queue.push(v);
            }
            if (graph.get(u).size) show("BFS", `Visit ${u} and enqueue unseen neighbors.`, () => [
                ["Neighbors", [...graph.get(u)].sort()], ["Queue", queue.slice(i + 1), ["brass"]], ["Group", [...component].sort(), ["teal"]]
            ]);
        }
        const group = [...component].sort();
        for (const x of group) rep.set(x, group[0]);
        if (group.length > 1) show("MAP", `Every member maps to ${group[0]}.`, () => [
            ["Group", group], ["Smallest", [group[0]], ["emerald"]]
        ]);
    }
    const chars = [...baseStr];
    const build = i => {
        const start = Math.max(0, i - 8), colors = Array(i - start).fill("teal").concat("brass");
        return [["Base", [...baseStr.slice(start, start + 10)], colors], ["Mapped", chars.slice(start, start + 10), colors]];
    };
    for (let i = 0; i < chars.length; ++i) {
        chars[i] = rep.get(chars[i]) ?? chars[i];
        show("REPLACE", `${baseStr[i]} → ${chars[i]} at index ${i}`, () => build(i));
    }
    return show("COMPLETE", "Each letter now uses its smallest equivalent.", () => build(chars.length), chars.join(""));
}

export default {
    id: 1061, title, stageOnly: true,
    subtitle: "Link equivalent letters in both directions. Search each connected component for its smallest letter.",
    fields: [
        {"key":"s1","type":"text","label":"First string","placeholder":"parker"},
        {"key":"s2","type":"text","label":"Second string","placeholder":"morris"},
        {"key":"baseStr","type":"text","label":"Base string","placeholder":"parser"}
    ],
    presets: [
        {"name":"Parker","input":{"s1":"parker","s2":"morris","baseStr":"parser"}},
        {"name":"Chain","input":{"s1":"abc","s2":"bcd","baseStr":"dead"}},
        {"name":"Separate groups","input":{"s1":"hello","s2":"world","baseStr":"hold"}}
    ],
    randomInput() {
        const word = () => Array.from({ length: 6 }, () => "abcdefghi"[roll(9)]).join("");
        return { s1: word(), s2: word(), baseStr: word() };
    },
    code: `class Solution {
public:
    string smallestEquivalentString(string s1, string s2, string baseStr) {
        map<char, set<char>> graph;   // Adjacency list: equivalence between characters
        int n = s1.size();

        // Build the graph based on character equivalence from s1 and s2
        for (int i = 0; i < n; ++i) {
            graph[s1[i]].insert(s2[i]);
            graph[s2[i]].insert(s1[i]);
        }

        map<char, bool> visited;
        map<char, char> representative;  // Maps each character to the smallest equivalent character

        // Traverse each character from 'a' to 'z'
        for (char c = 'a'; c <= 'z'; ++c) {
            if (visited[c])
                continue;

            // BFS to collect all characters in the equivalence class of \`c\`
            set<char> component;
            queue<char> que;

            visited[c] = true;
            component.insert(c);
            que.push(c);

            while (!que.empty()) {
                char u = que.front();
                que.pop();

                for (char v : graph[u]) {
                    if (!visited[v]) {
                        visited[v] = true;
                        component.insert(v);
                        que.push(v);
                    }
                }
            }

            // Find the smallest character in the component and map all to it
            char smallest = *component.begin();
            for (char x : component)
                representative[x] = smallest;
        }

        // Construct the result by transforming baseStr
        for (char& c : baseStr)
            if (representative.count(c))
                c = representative[c];

        return baseStr;
    }
};`.split("\n"),
    trace
};
