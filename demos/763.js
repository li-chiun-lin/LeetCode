import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "763. Partition Labels";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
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

function trace({ s }) {
    if (!/^[a-z]{1,500}$/.test(s)) throw Error("Use 1 to 500 lowercase letters.");
    const show = playback(), visited = new Set(), segments = [], result = [];
    let left, right, active;
    const build = () => {
        const [a, b] = active;
        const start = Math.max(0, Math.min(a - 3, s.length - 10));
        const letters = [...s.slice(start, start + 10)];
        const rows = [
            ["From " + start, letters, letters.map((_, i) => {
                const index = start + i;
                if (index === a || index === b) return "brass";
                return index >= left && index <= right ? "teal" : "neutral";
            }), 52],
            ["Span " + s[a], [a, b], ["brass", "brass"]]
        ];
        if (left !== undefined) rows.push(["Partition", [left, right], ["teal", "teal"]]);
        for (let i = 0; i < result.length; i += 6)
            rows.push([i ? "…" : "Lengths", result.slice(i, i + 6), Array(6).fill("emerald"), 72]);
        return rows;
    };
    for (let i = 0; i < s.length; i++) {
        if (visited.has(s[i])) continue;
        visited.add(s[i]);
        for (let j = s.length - 1; j >= i; j--) {
            if (s[j] !== s[i]) continue;
            active = [i, j];
            segments.push(active);
            show("LOCATE", "Scan backward to find the last " + s[i] + " at index " + j + ".", build);
            break;
        }
    }
    [left, right] = segments[0];
    for (let i = 1; i < segments.length; i++) {
        active = segments[i];
        if (right < active[0]) {
            result.push(right - left + 1);
            [left, right] = active;
            show("CUT", "Save length " + result.at(-1) + " and start a new partition.", build);
        } else {
            right = Math.max(right, active[1]);
            show("MERGE", "Overlapping spans share a partition ending at " + right + ".", build);
        }
    }
    result.push(right - left + 1);
    return show("COMPLETE", "Save the last partition · " + result.length + " parts.", build, result);
}

export default {
    id: 763, title, stageOnly: true,
    subtitle: "Find each letter’s first and last occurrence, then merge overlapping spans in first-occurrence order.",
    fields: [
        {"key":"s","type":"text","label":"Lowercase letters","placeholder":"ababcbacadefegdehijhklij"}
    ],
    presets: [
        {"name":"Three parts","input":{"s":"ababcbacadefegdehijhklij"}},
        {"name":"One span","input":{"s":"eccbbbbdec"}},
        {"name":"Separate pairs","input":{"s":"aabbcc"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 12 }, (_, i) => "abcdef"[3 * Math.floor(i / 6) + roll(3)]).join("") };
    },
    code: `class Solution {
public:
    vector<int> partitionLabels(string s) {
        vector<pair<int, int>> segments; // Stores the first and last occurrence of each character
        unordered_set<char> visited; // Tracks visited characters
        vector<int> result; // Stores the partition sizes

        // Identify segments for each unique character
        for (int i = 0; i < s.size(); ++i) {
            if (visited.count(s[i])) // Skip if character is already processed
                continue;

            visited.insert(s[i]);
            for (int j = s.size() - 1; j >= i; --j) {
                if (s[j] == s[i]) { // Find last occurrence of character
                    segments.push_back({i, j});
                    break;
                }
            }
        }

        // Merge overlapping segments to determine partitions
        int left = segments[0].first;
        int right = segments[0].second;

        for (int i = 1; i < segments.size(); ++i) {
            if (right < segments[i].first) { // Non-overlapping segment, finalize the previous partition
                result.push_back(right - left + 1);
                left = segments[i].first;
                right = segments[i].second;
            } else { // Merge overlapping segments
                right = max(right, segments[i].second);
            }
        }

        result.push_back(right - left + 1); // Add last partition size

        return result;
    }
};`.split("\n"),
    trace
};
