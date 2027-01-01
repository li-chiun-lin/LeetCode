import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function words(s) {
    check(typeof s === "string" && /^[a-z]{1,10}(,[a-z]{1,10}){0,5}$/.test(s), "Enter 1–6 comma-separated lowercase words of up to 10 letters.");
    return s.split(",");
}
const letters = n => Array.from({length:n}, () => "abc"[Math.floor(Math.random()*3)]).join("");

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 76;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:430, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"524 · Dictionary", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "524. Longest Word in Dictionary through Deleting", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    if (compact) {
        let y = top;
        rows.forEach(([label, data, focus, marked=[]], r) => {
            const {columns, height} = layout[r];
            drawPill(svg,210,y+15,204,29,label,{...TONES.indigo,fontSize:16});
            [...data].forEach((v,i) => {
                const count = Math.min(columns, data.length - Math.floor(i/columns)*columns);
                const pitch = Math.min(216,396/count);
                const x = 210 + (i%columns - (count-1)/2)*pitch;
                const tone = i===focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
                drawPill(svg,x,y+55+43*Math.floor(i/columns),pitch-3,34,v,{...tone,fontSize:17});
            });
            y += height;
        });
        lines.forEach((line,i) => svg.appendChild(svgEl("text", {
            x:210, y:footer+22+23*i, "text-anchor":"middle", "font-size":16,
            "font-family":"Segoe UI, sans-serif", fill:TONES.teal.fg
        },line.trim())));
        return svg;
    }
    const space = (430 - top - 78) / rows.length;
    rows.forEach(([label, data, focus, marked = []], r) => {
        const cells = [...data], y = top + (r + 0.5)*space;
        const pitch = Math.min(700 / Math.max(1,cells.length), cells.length===1?265:150);
        drawPill(svg, 105, y, 158, 36, label, {...TONES.indigo, fontSize:16});
        cells.forEach((value, i) => {
            const x = 548 + (i - (cells.length-1)/2)*pitch;
            const tone = i === focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
            drawPill(svg, x, y, pitch-6, 38, String(value), {...tone, fontSize:19});
            if (i === focus) drawArrowSegment(svg, [x,y-37], [x,y-22], tone.border);
        });
    });
    drawPill(svg, 460, 390, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 524,
    title: "524. Longest Word in Dictionary through Deleting — Sorted candidates",
    subtitle: "Test longest words first and break ties alphabetically. Each scan takes $O(|s|)$ time.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Source","type":"text","placeholder":"abpcplea"},
        {"key":"dictionary","label":"Comma-separated words","type":"text","placeholder":"ale,apple,monkey,plea"}
    ],
    presets: [
        {"name":"Skip a rival","input":{"s":"abpcplea","dictionary":"ale,apple,monkey,plea"}},
        {"name":"Tie","input":{"s":"abc","dictionary":"ac,ab"}},
        {"name":"No match","input":{"s":"abc","dictionary":"d,zz"}}
    ],
    randomInput() {
        return {s:letters(8),dictionary:[letters(5),letters(4),letters(2)].join(',')};
    },
    code: `class cmp
{
public:
    bool operator()(string& a, string& b)
    {
        if (a.size() == b.size())
            return a < b;
\x20\x20\x20\x20\x20\x20\x20\x20
        return a.size() > b.size();
    }
};
class Solution {
    bool check(string& str, string& sub)
    {
        int m = str.size();
        int n = sub.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m && j < n; ++i)
            if (str[i] == sub[j])
                ++ j;
\x20\x20\x20\x20\x20\x20\x20\x20
        return j == n;
    }
\x20\x20\x20\x20
public:
    string findLongestWord(string s, vector<string>& dictionary) {
        sort(begin(dictionary), end(dictionary), cmp());
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string& sub : dictionary)
            if (check(s, sub))
                return sub;
\x20\x20\x20\x20\x20\x20\x20\x20
        return "";
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {s,dictionary} = input, steps = [];
        function show(phase, note, rows, detail) {
            const snap = structuredClone({phase, note, rows, detail});
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                    // The player attaches the frameless wrapper after render returns.
                    if (globalThis.matchMedia?.("(max-width: 640px)").matches)
                        queueMicrotask(() => {
                            if (host.parentElement) host.parentElement.style.minWidth = "0";
                        });
                }
            }]});
        }
        function finish(result) {
            steps.at(-1).result = result;
            return steps;
        }
        check(typeof s==="string" && /^[a-z]{1,14}$/.test(s),"Use 1–14 lowercase letters for s.");
        const list=words(dictionary).sort((a,b)=>b.length-a.length || (a<b?-1:a>b?1:0));
        show("SORT","Try longer words first. Equal lengths use alphabetical order.",[["Source",s],["Order",list]]);
        for(const sub of list){
            const hits=[];
            for(let i=0;i<s.length && hits.length<sub.length;i++){
                if(s[i]===sub[hits.length]) hits.push(i);
                show("SCAN","Testing "+sub+" · matched "+hits.length+" of "+sub.length+".",
                    [["Source",s,i,hits],["Candidate",sub,hits.length],["Matched",hits.map(p=>s[p])]]);
            }
            if(hits.length===sub.length){
                show("COMPLETE","Return the first match, "+sub+".",[["Source",s,-1,hits],["Return",sub]]);
                return finish(sub);
            }
        }
        show("COMPLETE","No candidate fits. Return the empty string.",[["Source",s],["Return",['""']]]);
        return finish("");
    }
};
