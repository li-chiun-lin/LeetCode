import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({machines,average,i,left,right,moves,phase,note,work}) {
    const svg=createAtelierCanvas(920,495,note);
    drawAtelierHeader(svg,{title:"517. Super Washing Machines",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(121,830/machines.length),x=j=>460+(j-(machines.length-1)/2)*pitch;
    const scale=125/Math.max(1,...machines);
    drawPill(svg,460,97,511,28,"Target per machine = "+Number(average.toFixed(3)),TONES.indigo);
    machines.forEach((load,j)=>{
        const h=scale*load,tone=j===i?TONES.brass:TONES.indigo;
        svg.appendChild(svgEl("rect",{x:x(j)-29,y:130,width:58,height:138,rx:8,fill:tone.fill,stroke:tone.border}));
        svg.appendChild(svgEl("rect",{x:x(j)-24,y:263-h,width:48,height:h,rx:4,fill:tone.border}));
        drawPill(svg,x(j),292,64,29,load,tone);
        drawPill(svg,x(j),386,70,26,work[j]==null?"-":"out "+work[j],work[j]===moves?TONES.emerald:TONES.neutral);
    });
    svg.appendChild(svgEl("line",{x1:37,x2:883,y1:263-average*scale,y2:263-average*scale,stroke:P.emerald,"stroke-dasharray":"5 4","stroke-width":2}));
    if(i>=0) {
        drawPill(svg,x(i),338,69,26,left+right,TONES.brass);
        for(const [dir,count] of [[-1,left],[1,right]])if(count) {
            drawPill(svg,x(i+dir),338,64,27,count,TONES.teal);
            drawArrowSegment(svg,[x(i)+dir*36,338],[x(i+dir)-dir*34,338],P.teal);
        }
    }
    drawPill(svg,460,447,857,43,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 517, title: "517. Super Washing Machines — Outgoing flow",
    subtitle: "Measure deficits to both sides of each machine in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{key:"machines",label:"Dresses per machine",type:"array",placeholder:"1,0,5"}],
    presets: [{name:"Pass dresses along",input:{machines:[1,0,5]}},{name:"Send both ways",input:{machines:[0,3,0]}},{name:"Uneven total",input:{machines:[0,2,0]}}],
    randomInput() {
        const machines=[0,0,0,0,0,0];
        for(let j=0;j<18;j++)machines[Math.floor(Math.random()*6)]++;
        return {machines};
    },
    code: `class Solution {
public:
    int findMinMoves(vector<int>& machines) {
        int n = machines.size();
        int sum = accumulate(begin(machines), end(machines), 0);

        if (sum % n)
            return -1;

        int average = sum / n;
        int moves = 0;
        int expectedLeft = 0, expectedRight = sum;
        int actualLeft = 0, actualRight = sum;

        for (int load : machines)
        {
            // Exclude this machine from both sides before measuring deficits.
            expectedRight -= average;
            actualRight -= load;
            int left = max(expectedLeft - actualLeft, 0);
            int right = max(expectedRight - actualRight, 0);
            moves = max(moves, left + right);
            expectedLeft += average;
            actualLeft += load;
        }

        return moves;
    }
};`.split("\n"),
    trace({machines}) {
        if(!Array.isArray(machines)||!machines.length||machines.length>9||machines.some(x=>!Number.isInteger(x)||x<0||x>100000))
            throw Error("machines needs 1 to 9 integer loads between 0 and 100000.");
        const n=machines.length,sum=machines.reduce((a,b)=>a+b),average=sum/n,work=[],steps=[];
        let moves=0,expectedLeft=0,expectedRight=sum,actualLeft=0,actualRight=sum;
        function show(phase,note,i=-1,left=0,right=0) {
            const snap={phase,note,machines,average,moves,i,left,right,work:[...work]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        show("TOTAL","Distribute "+sum+" dresses across "+n+" machines.");
        if(sum%n)moves=-1;
        else for(const [i,load] of machines.entries()) {
            expectedRight-=average;
            actualRight-=load;
            const left=Math.max(expectedLeft-actualLeft,0),right=Math.max(expectedRight-actualRight,0);
            work.push(left+right);
            moves=Math.max(moves,left+right);
            show("DEFICITS","Send "+left+" left and "+right+" right. Maximum outgoing load = "+moves+".",i,left,right);
            expectedLeft+=average;
            actualLeft+=load;
        }
        show("COMPLETE",moves<0?"The total is indivisible. Return -1.":"The largest outgoing load requires "+moves+" moves.");
        steps.at(-1).result=moves;
        return steps;
    }
};
