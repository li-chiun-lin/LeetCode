import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "567. Permutation in String";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Window counts", {...TONES.indigo, fontSize: 14});
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function trace({s1, s2}) {
    check([s1,s2].every(s => typeof s === "string" && /^[a-z]*$/.test(s)), "Use lowercase letters.");
    const show = playback(), n = s1.length;
    const h1 = Array(26).fill(0), h2 = Array(26).fill(0);
    const key = c => c.charCodeAt(0) - 97;
    function frame(left, right) {
        const start = Math.max(0, right - 9);
        const cells = [...s2.slice(start, start+10)];
        const rows = [["Text", cells, right-start, cells.map((_, i) => i).filter(i => i+start >= left && i+start <= right)]];
        const used = h1.map((_, i) => i).filter(i => h1[i] || h2[i]);
        for (let i = 0; i < used.length; i += 9) {
            const keys = used.slice(i, i+9);
            const equal = keys.flatMap((k,j) => h1[k] === h2[k] ? [j] : []);
            rows.push(["Letter", keys.map(k => String.fromCharCode(k+97))],
                ["Target", keys.map(k => h1[k]), -1, equal], ["Window", keys.map(k => h2[k]), -1, equal]);
        }
        return {rows};
    }
    if (!n || n > s2.length)
        return show("COMPLETE", !n ? "Empty pattern matches." : "Pattern exceeds text length.",
            () => ({rows: [["Pattern", [...s1.slice(0,10)]], ["Text", [...s2.slice(0,10)]]]}), !n);
    for (const c of s1) h1[key(c)]++;
    for (let i = 0; i < n-1; i++) h2[key(s2[i])]++;
    show("SEED", "Load the first " + (n-1) + " letters.", () => frame(0, n-2));
    for (let i = n-1; i < s2.length; i++) {
        const left = i-n+1;
        h2[key(s2[i])]++;
        if (h1.every((v,k) => v === h2[k]))
            return show("COMPLETE", "All counts match at index " + left + ".", () => frame(left,i), true);
        show("SLIDE", "Counts differ. Remove " + s2[left] + " at " + left + ".", () => frame(left,i));
        h2[key(s2[left])]--;
    }
    return show("COMPLETE", "No window matched.", () => frame(s2.length-n+1,s2.length-1), false);
}

export default {
    id: 567, title, stageOnly: true,
    subtitle: "Compare two 26-letter histograms after each incoming character.",
    fields: [
        {"key":"s1","label":"s1","type":"text","placeholder":"ab"},
        {"key":"s2","label":"s2","type":"text","placeholder":"eidbaooo"}
    ],
    presets: [
        {"name":"Middle match","input":{"s1":"ab","s2":"eidbaooo"}},
        {"name":"No match","input":{"s1":"ab","s2":"eidboaoo"}},
        {"name":"Repeated","input":{"s1":"aab","s2":"caba"}},
        {"name":"Too short","input":{"s1":"abc","s2":"ab"}}
    ],
    randomInput() {
        const word = n => Array.from({length: n}, () => "abcd"[roll(4)]).join("");
        return {s1: word(3), s2: word(9)};
    },
    code: `class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        if (s1.size() > s2.size())
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> h1(26);
        int n = s1.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : s1)
            ++ h1[c - 'a'];
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> h2(26);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n - 1; ++i)
            ++ h2[s2[i] - 'a'];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 1; i < s2.size(); ++i)
        {
            ++ h2[s2[i] - 'a'];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (h1 == h2)
                return true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            -- h2[s2[i - n + 1] - 'a'];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace: trace
};
