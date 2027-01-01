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
    if (compact) drawAtelierHeader(svg, {width:420, title:"522 · All-pairs scan", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "522. Longest Uncommon Subsequence II", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 522,
    title: "522. Longest Uncommon Subsequence II — All-pairs scan",
    subtitle: "Scan every other word for each candidate in $O(n^2 L)$ time.",
    stageOnly: true,
    fields: [
        {"key":"strs","label":"Words separated by commas","type":"text","placeholder":"aba,cdc,eae"}
    ],
    presets: [
        {"name":"Three rivals","input":{"strs":"aba,cdc,eae"}},
        {"name":"Duplicates","input":{"strs":"aaa,aaa,aa"}},
        {"name":"Short winner","input":{"strs":"abc,abc,d"}}
    ],
    randomInput() {
        return {strs:[letters(3),letters(4),letters(3)].join(',')};
    },
    code: `class Solution {
    bool check(string& a, string& b)
    {
        if (b.size() < a.size())
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        int i = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : b)
            if (i < a.size() && a[i] == c)
                ++ i;
\x20\x20\x20\x20\x20\x20\x20\x20
        return i == a.size();
    }
\x20\x20\x20\x20
public:
    int findLUSlength(vector<string>& strs) {
        int n = strs.size();
        int ret = -1;
        int j = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            for (j = 0; j < n; ++j)
            {
                if (j == i)
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (check(strs[i], strs[j]))
                    break;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (j == n)
                ret = max(ret, (int)strs[i].size());
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {strs} = input, steps = [];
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
        const list=words(strs);
        check(list.length>=2,"Supply at least two words.");
        let best=-1;
        for(const [i,a] of list.entries()){
            let j=0;
            for(;j<list.length;j++){
                if(i===j) continue;
                const b=list[j], hits=[];
                const frame=(phase,note,p)=>show(phase,note,[["Candidate "+i,a,hits.length],["Host "+j,b,p,hits],["Best",[best]]]);
                if(b.length<a.length){frame("SHORT","This host has too few letters.");continue;}
                for(const [p,c] of [...b].entries()){
                    if(hits.length<a.length && a[hits.length]===c) hits.push(p);
                    frame("SCAN","Matched "+hits.length+" of "+a.length+" letters in order.",p);
                }
                if(hits.length===a.length){frame("REJECT","The host contains this candidate. Stop its search.");break;}
            }
            if(j===list.length){
                best=Math.max(best,a.length);
                show("UNCOMMON","No host contains "+a+".", [["Candidate",a],["Best",[best],0]]);
            }
        }
        show("COMPLETE","Longest uncommon length = "+best+".",[["Lengths",list.map(s=>s.length)],["Return",[best],0]]);
        return finish(best);
    }
};
