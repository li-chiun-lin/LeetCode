import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({m,n,total,used,ones,phase,note,slot,cell,history}) {
    const svg=createAtelierCanvas(920,546,note);
    drawAtelierHeader(svg,{title:"519. Random Flip Matrix",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,231,92,371,29,"Matrix    row-major cell IDs",TONES.teal);
    drawPill(svg,682,92,390,29,"Live slots = "+total+"    slot / cell",TONES.indigo);
    const size=Math.min(75,362/n,263/m),x=j=>231+(j-(n-1)/2)*size,y=i=>256+(i-(m-1)/2)*size;
    for(let id=0;id<m*n;id++) {
        const cx=x(id%n),cy=y(Math.floor(id/n)),tone=id===cell?TONES.brass:ones.has(id)?TONES.emerald:TONES.neutral;
        drawCard(svg,cx-size/2+2,cy-size/2+2,size-4,size-4,tone.border,1.6,tone.fill,7);
        svg.appendChild(svgEl("text",{x:cx,y:cy-7,fill:tone.fg,"font-size":10,"text-anchor":"middle"},"#"+id));
        svg.appendChild(svgEl("text",{x:cx,y:cy+13,fill:tone.fg,"font-size":17,"text-anchor":"middle"},ones.has(id)?1:0));
    }
    const sx=j=>530+j%4*100,sy=j=>144+Math.floor(j/4)*51;
    for(let j=0;j<m*n;j++) {
        const live=j<total;
        drawPill(svg,sx(j),sy(j),87,33,j+" / "+(live?used.get(j)??j:"-"),
            j===slot?TONES.brass:!live?TONES.neutral:used.has(j)?TONES.teal:TONES.indigo);
    }
    drawPill(svg,675,400,421,27,"Teal = remapped    |    Gray = retired",TONES.neutral);
    drawPill(svg,460,447,845,32,"Latest operations    "+history.slice(-6).join("    "),TONES.teal);
    drawPill(svg,460,500,854,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    if(phase==="DRAW") {
        const cx=x(cell%n),cy=y(Math.floor(cell/n)),a=sx(slot),b=sy(slot);
        const gap=cy-size/2;
        svg.appendChild(svgEl("path",{d:"M"+a+" "+(b-18)+" v-5 H446 V"+gap+" H"+cx,fill:"none",stroke:P.brass,"stroke-width":2}));
        drawArrowSegment(svg,[cx,gap],[cx,gap+9],P.brass);
    }
    return svg;
}

export default {
    id: 519, title: "519. Random Flip Matrix — Sparse remapping",
    subtitle: "Replay draws and resets with an ordered map in $O(\\log(f+2))$ time per flip and $O(f)$ space after $f$ flips.",
    stageOnly: true,
    fields: [{key:"m",label:"Rows",type:"number",placeholder:"2"},{key:"n",label:"Columns",type:"number",placeholder:"3"},
        {key:"draws",label:"Draws (-1 resets)",type:"array",placeholder:"1,1,3,-1,0"}],
    presets: [{name:"Repeat a slot",input:{m:2,n:3,draws:[1,1,1,1]}},
        {name:"Reset between flips",input:{m:3,n:2,draws:[4,2,-1,4,4]}},
        {name:"Exhaust the pool",input:{m:2,n:2,draws:[3,1,5,0]}}],
    randomInput() {
        const r=()=>Math.floor(Math.random()*100),a=r()%6;
        return {m:3,n:4,draws:[a,a,r(),r(),r(),-1,r(),r()]};
    },
    code: `class Solution {
    map<int, int> used;
    int col;
    int all;
    int total;

public:
    Solution(int m, int n) {
        col = n;
        all = m * n;
        total = all;
    }

    vector<int> flip() {
        // Draw from the old range, then use total as the last live slot.
        int slot = rand() % total--;
        int cell = used.find(slot) == end(used) ? slot : used[slot];
        used[slot] = used.find(total) == end(used) ? total : used[total];

        return {cell / col, cell % col};
    }

    void reset() {
        used.clear();
        total = all;
    }
};`.split("\n"),
    trace({m,n,draws}) {
        for(const [key,v] of Object.entries({m,n}))if(!Number.isInteger(v)||v<1||v>5)
            throw Error(key+" must be a whole dimension from 1 to 5.");
        if(m*n>20)throw Error("Choose m and n with at most 20 cells in total.");
        if(!Array.isArray(draws)||!draws.length||draws.length>60||draws.some(v=>!Number.isInteger(v)||v< -1||v>2147483647))
            throw Error("draws needs 1 to 60 integers from 0 to 2147483647, or -1 for reset.");
        const used=new Map(),ones=new Set(),history=[],result=[],steps=[];
        let total=m*n;
        function show(phase,note,slot=-1,cell=-1) {
            const snap={phase,note,slot,cell,m,n,total,used:new Map(used),ones:new Set(ones),history:[...history]};
            steps.push({title:phase+" with "+total+" slots",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        show("INIT","All slots initially refer to their own cell IDs.");
        for(const [i,draw] of draws.entries()) {
            if(draw===-1) {
                used.clear();ones.clear();total=m*n;
                history.push("reset");result.push(null);
                show("RESET","Clear the remapping and restore all "+total+" cells.");
                continue;
            }
            if(!total)throw Error("No zero cells remain before draw "+(i+1)+". Insert -1 to reset first.");
            const slot=draw%total,cell=used.get(slot)??slot;
            show("DRAW",draw+" % "+total+" = "+slot+". This slot points to cell "+cell+".",slot,cell);
            --total;
            used.set(slot,used.get(total)??total);
            ones.add(cell);
            const pair=[Math.floor(cell/n),cell%n];
            result.push(pair);history.push("("+pair.join(", ")+")");
            show("FLIP","Return "+history.at(-1)+(slot===total?". Retire the last slot.":". Move cell "+used.get(slot)+" into slot "+slot+"."),slot,cell);
        }
        show("COMPLETE","Last operation = "+history.at(-1)+". Remaining zero cells = "+total+".");
        steps.at(-1).result=result;
        return steps;
    }
};
