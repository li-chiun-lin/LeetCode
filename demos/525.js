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
    if (compact) drawAtelierHeader(svg, {width:420, title:"525 · Balance buckets", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "525. Contiguous Array", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 525,
    title: "525. Contiguous Array — Balance buckets",
    subtitle: "Group indices by signed balance, then measure each span in $O(n \\log n)$ total time.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Binary values","type":"array","placeholder":"0,1,0"}
    ],
    presets: [
        {"name":"Repeated balance","input":{"nums":[0,1,0]}},
        {"name":"No span","input":{"nums":[1,1]}},
        {"name":"Full span","input":{"nums":[1,1,0,0]}}
    ],
    randomInput() {
        return {nums:Array.from({length:9},()=>roll(2))};
    },
    code: `class Solution {
public:
    int findMaxLength(vector<int>& nums) {
        int n = nums.size();
        map<int, vector<int>> idx;
        int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        idx[0].push_back(-1);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            c += nums[i] ? 1 : -1;
            idx[c].push_back(i);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = 0;
        for (auto &h : idx)
            if (h.second.size() >= 2)
                m = max(m, h.second.back() - h.second.front());
\x20\x20\x20\x20\x20\x20\x20\x20
        return m;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {nums} = input, steps = [];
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
        ints(nums,0,1);
        const idx=new Map([[0,[-1]]]),balances=[0];
        let c=0,m=0;
        for(const [i,x] of nums.entries()){
            c+=x?1:-1;
            balances.push(c);
            if(!idx.has(c))idx.set(c,[]);
            idx.get(c).push(i);
            show("APPEND","Balance "+c+" now includes index "+i+". Index −1 denotes the empty prefix.",
                [["Input",nums,i],["Prefix",balances,i+1],["Bucket "+c,idx.get(c)]]);
        }
        for(const key of sorted(idx)){
            const a=idx.get(key);
            if(a.length>=2)m=Math.max(m,a.at(-1)-a[0]);
            show("SPAN","Balance "+key+" · "+(a.length<2?"one occurrence":"span "+(a.at(-1)-a[0])),
                [["Bucket "+key,a],["Prefix",balances,-1,a.map(i=>i+1)],["Best",[m]]]);
        }
        show("COMPLETE","Maximum balanced length = "+m+".",[["Input",nums],["Best",[m],0]]);
        return finish(m);
    }
};
