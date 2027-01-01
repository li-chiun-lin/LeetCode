import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "609. Find Duplicate File in System";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 420, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 420 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 420 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ w, pill }, { rows, total }) {
    const x = w * 0.25;
    pill(x, 104, w * 0.42, "Content", "indigo");
    pill(w * 0.71, 104, w * 0.49, "Files · " + total, "indigo");
    rows.forEach(({ key, path, active, duplicate }, i) => {
        const y = 151 + 40 * i;
        const tone = active ? "brass" : duplicate ? "teal" : "neutral";
        pill(x, y, w * 0.42, key, tone);
        pill(w * 0.71 - 5, y, w * 0.49, path, tone);
    });
}

function trace({ paths }) {
    const { show, finish } = playback();
    const groups = new Map(), result = [];
    let total = 0;
    function frame(focus, duplicatesOnly = false) {
        return () => {
            const rows = [];
            const keys = [...groups.keys()].sort();
            if (focus) keys.unshift(...keys.splice(keys.indexOf(focus), 1));
            for (const key of keys) {
                const files = groups.get(key);
                if (duplicatesOnly && files.length === 1) continue;
                for (const path of files.slice(-5)) {
                    rows.push({ key, path, active: key === focus, duplicate: files.length > 1 });
                    if (rows.length === 5) return { rows, total };
                }
            }
            return { rows, total };
        };
    }
    const entries = Array.isArray(paths) ? paths : paths.split(/[;\n]+/);
    for (const entry of entries) {
        const [dir, ...files] = entry.trim().split(/\s+/);
        for (const file of files) {
            const idx = file.indexOf("(");
            if (idx < 1 || !file.endsWith(")")) throw Error("Use name.txt(content).");
            const key = file.slice(idx);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(dir + "/" + file.slice(0, idx));
            total++;
            show("INDEX", "Append path to its content group.", frame(key));
        }
    }
    for (const key of [...groups.keys()].sort()) {
        const files = groups.get(key);
        if (files.length > 1) result.push(files);
        show(files.length > 1 ? "KEEP" : "SKIP", "Paths with this content · " + files.length, frame(key));
    }
    return finish(result, "Duplicate groups · " + result.length, frame(null, true));
}

export default {
    id: 609, title, stageOnly: true,
    subtitle: "Group full paths by parenthesized content and retain repeated keys.",
    fields: [
        {"key":"paths","type":"text","label":"Directories separated by ;","placeholder":"root/a 1.txt(abcd) 2.txt(efgh); root/c 3.txt(abcd); root 4.txt(efgh)"}
    ],
    presets: [
        {"name":"Two groups","input":{"paths":"root/a 1.txt(abcd) 2.txt(efgh); root/c 3.txt(abcd); root 4.txt(efgh)"}},
        {"name":"All unique","input":{"paths":"root x.txt(red) y.txt(blue)"}},
        {"name":"Same filename","input":{"paths":"root/a x.txt(a); root/b x.txt(a); root/c x.txt(b)"}}
    ],
    randomInput() {
        return { paths: ["a","b","c"].map(dir =>
            "root/" + dir + " x.txt(" + roll(3) + ") y.txt(" + roll(3) + ")").join("; ") };
    },
    code: `class Solution {
public:
    vector<vector<string>> findDuplicate(vector<string>& paths) {
        map<string, vector<string>> mp;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& p : paths)
        {
            stringstream ss(p);
            string dir;
            string file;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ss >> dir;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (ss >> file)
            {
                int idx = file.find('(');
                string fn = file.substr(0, idx);
                string content = file.substr(idx);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                mp[content].push_back(dir + "/" + fn);
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<vector<string>> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : mp)
            if (h.second.size() > 1)
                ret.push_back(h.second);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
