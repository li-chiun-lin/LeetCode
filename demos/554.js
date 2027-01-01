import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, drawCard, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
const sorted = map => [...map.keys()].sort((a,b) => a-b);
const roll = n => Math.floor(Math.random()*n);

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 290;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:530, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"554 · Interior seams", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "554. Brick Wall", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {bricks,width,cut,row}=detail,unit=(compact?384:820)/width,h=200/bricks.length;
    bricks.forEach((line,i)=>{
        let x=compact?18:50;
        for(const v of line){
            const tone=i===row?TONES.brass:TONES.indigo;
            drawCard(svg,x+2,78+h*i,v*unit-4,h-5,tone.border,1.6,tone.fill,5);
            svg.appendChild(svgEl("text",{x:x+unit*v/2,y:81+h*(i+0.5),"text-anchor":"middle","font-size":16,fill:tone.fg},v));
            x+=v*unit;
        }
    });
    if(cut)svg.appendChild(svgEl("path",{d:"M"+((compact?18:50)+unit*cut)+" 71v212",stroke:TONES.teal.border,"stroke-width":3,"stroke-dasharray":"6 4"}));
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
    const space = (530 - top - 78) / rows.length;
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
    drawPill(svg, 460, 490, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 554,
    title: "554. Brick Wall — Interior seams",
    subtitle: "Count interior prefix widths in an ordered map. $O(B \\log(B+1))$ for B bricks.",
    stageOnly: true,
    fields: [
        {"key":"wall","label":"Widths with commas, / between rows","type":"text","placeholder":"1,2,2,1/3,1,2/1,3,2/2,4/3,1,2/1,3,1,1"}
    ],
    presets: [
        {"name":"Shared seam","input":{"wall":"1,2,2,1/3,1,2/1,3,2/2,4/3,1,2/1,3,1,1"}},
        {"name":"No seams","input":{"wall":"3/3/3"}},
        {"name":"Perfect cut","input":{"wall":"2,1/2,1"}}
    ],
    randomInput() {
        const a=1+roll(5);return {wall:a+','+(6-a)+'/2,4/1,1,4'};
    },
    code: `class Solution {
public:
    int leastBricks(vector<vector<int>>& wall) {
        map<int, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& w : wall)
        {
            int sum = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 0; j < w.size() - 1; ++j)
                ++ hit[sum += w[j]];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
            ret = max(ret, h.second);
\x20\x20\x20\x20\x20\x20\x20\x20
        return wall.size() - ret;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {wall} = input, steps = [];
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
        check(typeof wall==="string" && /^[1-9](?:[,/][1-9]){0,59}$/.test(wall),"Separate single-digit positive widths by commas and rows by /.");
        const bricks=wall.split("/").map(r=>r.split(",").map(Number)),sum=a=>a.reduce((x,y)=>x+y,0),width=sum(bricks[0]);
        check(bricks.length<=6 && width<=12 && bricks.every(a=>sum(a)===width),"Use 1–6 equal rows of width at most 12.");
        const hit=new Map();
        function frame(phase,note,cut,row){
            const keys=sorted(hit);
            show(phase,note,[["Seam",keys,keys.indexOf(cut)],["Rows aligned",keys.map(k=>hit.get(k)),keys.indexOf(cut)]],{bricks,width,cut,row});
        }
        frame("WALL","Only internal seams count. Both outer edges are excluded.");
        for(const [i,line] of bricks.entries()){
            let x=0;
            for(let j=0;j<line.length-1;j++){
                x+=line[j];hit.set(x,(hit.get(x)??0)+1);
                frame("SEAM","Row "+(i+1)+" has a seam at "+x+".",x,i);
            }
        }
        let best=0,cut;
        for(const x of sorted(hit)){
            if(hit.get(x)>best){best=hit.get(x);cut=x;}
            frame("COMPARE","Best alignment so far = "+best+" rows.",x);
        }
        const result=bricks.length-best;
        frame("COMPLETE",bricks.length+" rows − "+best+" aligned seams = "+result+" crossed bricks.",cut);
        return finish(result);
    }
};
