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
    if (compact) drawAtelierHeader(svg, {width:420, title:"546 · Carry and merge", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "546. Remove Boxes", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 546,
    title: "546. Remove Boxes — Carry and merge",
    subtitle: "Memoize endpoints and carried boxes in $O(n^3)$ space and $O(n^4)$ time.",
    stageOnly: true,
    fields: [
        {"key":"boxes","label":"Box colors (integers)","type":"array","placeholder":"1,2,1"}
    ],
    presets: [
        {"name":"Bridge","input":{"boxes":[1,2,1]}},
        {"name":"One run","input":{"boxes":[2,2,2]}},
        {"name":"Nested","input":{"boxes":[1,3,2,2,2,3,4,3,1]}}
    ],
    randomInput() {
        return {boxes:Array.from({length:6},()=>1+roll(3))};
    },
    code: `class Solution {
    int dfs(vector<int>& boxes, int i, int j, int k, vector<vector<vector<int>>>& dp)
    {
        if (i > j)
            return 0;

        if (dp[i][j][k])
            return dp[i][j][k];

        int ii = i;
        int kk = k;

        while (ii + 1 <= j && boxes[ii + 1] == boxes[ii])
        {
            ++ii;
            ++kk;
        }

        int ret = (kk + 1) * (kk + 1) + dfs(boxes, ii + 1, j, 0, dp);

        for (int jj = ii + 1; jj <= j; ++jj)
            if (boxes[ii] == boxes[jj])
                ret = max(ret, dfs(boxes, ii + 1, jj - 1, 0, dp) + dfs(boxes, jj, j, kk + 1, dp));

        return dp[i][j][k] = ret;
    }

public:
    int removeBoxes(vector<int>& boxes) {
        int n = boxes.size();
        vector<vector<vector<int>>> dp(n,\x20
            vector<vector<int>>(n,\x20
            vector<int>(n)));

        return dfs(boxes, 0, n - 1, 0, dp);
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {boxes} = input, steps = [];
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
        ints(boxes,1,100,9);
        const dp=new Map();
        function dfs(i,j,k){
            if(i>j)return 0;
            const key=[i,j,k].join(","),range=boxes.map((_,p)=>p).slice(i,j+1);
            let ii=i,kk=k;
            function frame(phase,note,value,p=ii){
                show(phase,note,[["Colors",boxes,p,range],["i · j · carry",[i,j,k]],["Run · score",[kk+1,value]]]);
            }
            if(dp.has(key)){frame("CACHE","Reuse the stored score for this interval.",dp.get(key));return dp.get(key);}
            while(ii+1<=j && boxes[ii+1]===boxes[ii]){ii++;kk++;}
            frame("GROUP","Compress equal neighbors at the left edge. First try removing this run.","?");
            let ret=(kk+1)**2+dfs(ii+1,j,0);
            frame("REMOVE","Score "+(kk+1)**2+" now plus the remaining interval.",ret);
            for(let jj=ii+1;jj<=j;jj++)if(boxes[ii]===boxes[jj]){
                frame("BRIDGE","Clear the gap and carry "+(kk+1)+" boxes to position "+jj+".",ret,jj);
                const gap=dfs(ii+1,jj-1,0),tail=dfs(jj,j,kk+1);
                ret=Math.max(ret,gap+tail);
                frame("MERGE","Gap "+gap+" + merged tail "+tail+". Keep the higher score.",ret,jj);
            }
            dp.set(key,ret);
            frame("STORE","Save dp["+key+"] = "+ret+".",ret);
            return ret;
        }
        const result=dfs(0,boxes.length-1,0);
        show("COMPLETE","Return the best score over all removal orders.",[["Colors",boxes],["Score",[result],0]]);
        return finish(result);
    }
};
