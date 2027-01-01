import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1233. Remove Sub-Folders from the Filesystem";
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

function trace({ folder }) {
    const paths = typeof folder === "string" ? JSON.parse(folder) : [...folder];
    if (!paths.length || !paths.every(p => /^(\/[a-z]+)+$/.test(p))) throw Error("Enter absolute folder paths.");
    paths.sort();
    const show = playback(), roots = [paths[0]];
    let current = paths[0], last = current, nested = false;
    const build = () => [
        ["Prefix", [last + "/"], ["indigo"]],
        ["Path", [current], [nested ? "crimson" : "teal"]],
        [roots.length > 6 ? "Last 6" : "Kept", roots.slice(-6), Array(6).fill("emerald")]
    ];
    show("SORT", "Keep the first path in lexical order.", build);
    for (let i = 1; i < paths.length; ++i) {
        current = paths[i];
        last = roots.at(-1);
        nested = current.startsWith(last + "/");
        if (!nested) roots.push(current);
        show(nested ? "SKIP" : "KEEP", nested ? "The prefix includes a directory separator." : "This path starts a new root.", build);
    }
    return show("COMPLETE", "Retained roots · " + roots.length, build, roots);
}

export default {
    id: 1233, title, stageOnly: true,
    subtitle: "Sort paths and check for a slash directly after the last retained prefix.",
    fields: [
        {"key":"folder","type":"text","label":"Folders (JSON)","placeholder":"[\"/a/b\",\"/a\",\"/c/d\",\"/c/d/e\",\"/c/f\"]"}
    ],
    presets: [
        {"name":"Nested","input":{"folder":"[\"/a/b\",\"/a\",\"/c/d\",\"/c/d/e\",\"/c/f\"]"}},
        {"name":"Shared spelling","input":{"folder":"[\"/ab\",\"/a\",\"/ab/c\"]"}},
        {"name":"Deep tree","input":{"folder":"[\"/x/y/z\",\"/x/y\",\"/x\"]"}}
    ],
    randomInput() {
        const root = "/" + "abcd"[roll(4)];
        return { folder: JSON.stringify([root + "/x", root, root + "z", "/p", "/p/" + "xyz"[roll(3)]]) };
    },
    code: `class Solution {
public:
    vector<string> removeSubfolders(vector<string>& folder) {
        // Sort folder paths lexicographically so that parent folders come before their subfolders
        sort(folder.begin(), folder.end());

        vector<string> result;
        result.push_back(folder[0]); // Always include the first folder (guaranteed to be a root)

        for (int i = 1; i < folder.size(); ++i) {
            const string& current = folder[i];
            const string& lastIncluded = result.back();

            // Check if current folder is a subfolder of the last added one
            // Must match prefix + '/' to avoid false positives (e.g., "/a" and "/ab")
            if (current.compare(0, lastIncluded.size(), lastIncluded) != 0 || current[lastIncluded.size()] != '/') {
                result.push_back(current); // Not a subfolder, add to result
            }
        }

        return result;
    }
};`.split("\n"),
    trace
};
