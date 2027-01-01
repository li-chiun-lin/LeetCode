import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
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
    if (compact) drawAtelierHeader(svg, {width:420, title:"526 · Swap search", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "526. Beautiful Arrangement", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 526,
    title: "526. Beautiful Arrangement — Descending swaps",
    subtitle: "Fix positions from right to left and undo every swap. Worst case $O(n!)$ search.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"Size (1–6)","type":"number","placeholder":"3"}
    ],
    presets: [
        {"name":"Two choices","input":{"n":3}},
        {"name":"Only one","input":{"n":1}},
        {"name":"Pruned branches","input":{"n":4}}
    ],
    randomInput() {
        return {n:2+roll(4)};
    },
    code: `class Solution {
    int dfs(vector<int>& sel, int i)
    {
        if (i <= 0)
            return 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
        int k = i - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        for(int j = 0; j < i; ++j)
        {
            if (sel[j] % i == 0 || i % sel[j] == 0)
            {
                swap(sel[j], sel[k]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ret += dfs(sel, k);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                swap(sel[j], sel[k]);
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
public:
    int countArrangement(int n) {
        vector<int> sel(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            sel[i] = i + 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(sel, n);
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {n} = input, steps = [];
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
        ints([n],1,6);
        const sel=Array.from({length:n},(_,i)=>i+1),positions=[...sel];
        function dfs(i){
            if(i<=0){
                show("LEAF","Every position fits. Return one arrangement.",[["Position",positions],["Arrangement",sel]]);
                return 1;
            }
            let ret=0;
            const k=i-1;
            for(let j=0;j<i;j++){
                const v=sel[j],ok=v%i===0 || i%v===0;
                show(ok?"LEGAL":"PRUNE",v+" and position "+i+(ok?" pass divisibility.":" fail both tests."),
                    [["Position",positions,k],["Selection",sel,j,positions.slice(i).map(x=>x-1)],["Local count",[ret]]]);
                if(ok){
                    [sel[j],sel[k]]=[sel[k],sel[j]];
                    ret+=dfs(k);
                    [sel[j],sel[k]]=[sel[k],sel[j]];
                    show("RESTORE","Undo the swap at position "+i+".",[["Selection",sel,j],["Local count",[ret],0]]);
                }
            }
            return ret;
        }
        const result=dfs(n);
        show("COMPLETE","All swaps restored. Return "+result+".",[["Selection",sel],["Count",[result],0]]);
        return finish(result);
    }
};
