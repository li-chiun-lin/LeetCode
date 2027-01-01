import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
const sorted = map => [...map.keys()].sort((a,b) => a-b);
const roll = n => Math.floor(Math.random()*n);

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
    if (compact) drawAtelierHeader(svg, {width:420, title:"532 · Frequencies", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "532. K-diff Pairs in an Array", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 532,
    title: "532. K-diff Pairs in an Array — Ordered frequencies",
    subtitle: "Count each distinct pair once using a frequency map in $O(n \\log n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Values","type":"array","placeholder":"3,1,4,1,5"},
        {"key":"k","label":"Difference","type":"number","placeholder":"2"}
    ],
    presets: [
        {"name":"Repeated keys","input":{"nums":[3,1,4,1,5],"k":2}},
        {"name":"Equal values","input":{"nums":[1,1,1,2],"k":0}},
        {"name":"No partner","input":{"nums":[-1,3],"k":2}}
    ],
    randomInput() {
        return {nums:Array.from({length:7},()=>roll(9)-3),k:roll(5)};
    },
    code: `class Solution {
public:
    int findPairs(vector<int>& nums, int k) {
        int n = nums.size();
        int c = 0;
        map<int, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
            ++ hit[x];
\x20\x20\x20\x20\x20\x20\x20\x20
        if (k == 0)
        {
            for (auto &h : hit)
                c += h.second >= 2;
        }
        else
        {
            for (auto &h : hit)
                c += hit[h.first - k] > 0;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return c;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {nums,k} = input, steps = [];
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
        ints(nums,-99,99,7);ints([k],0,99);
        const hit=new Map();
        let count=0;
        function frame(phase,note,x,p){
            const keys=sorted(hit);
            show(phase,note,[["Values",nums],["Key",keys,keys.indexOf(x),[keys.indexOf(p)]],["Hits · pairs "+count,keys.map(v=>hit.get(v)),keys.indexOf(x)]]);
        }
        for(const x of nums){hit.set(x,(hit.get(x)??0)+1);frame("COUNT","Record "+x+".",x);}
        for(const x of sorted(hit)){
            const p=x-k;
            if(k && !hit.has(p))hit.set(p,0);
            const ok=k?hit.get(p)>0:hit.get(x)>=2;
            if(ok)count++;
            frame(ok?"PAIR":"MISS",k?"Look up "+p+" for "+x+".":"Equal values need two occurrences.",x,p);
        }
        frame("COMPLETE","Return "+count+" distinct pairs.");
        return finish(count);
    }
};
