import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({n,i,f0,f1,fn,note,phase}) {
    const svg=createAtelierCanvas(920,403,note);
    drawAtelierHeader(svg,{title:"509. Fibonacci Number",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const dx=Math.min(62,840/(n+1));
    for(let j=0;j<=n;j++)drawPill(svg,460+(j-n/2)*dx,106,dx-2,27,j,j===i?TONES.brass:j<i?TONES.teal:TONES.neutral);
    if(n>=2) {
        drawPill(svg,252,183,316,47,"f0 = F("+(i-2)+") = "+f0,TONES.indigo);
        drawPill(svg,668,183,316,47,"f1 = F("+(i-1)+") = "+f1,TONES.teal);
    }
    drawPill(svg,460,275,382,47,(n>=2?"fn = ":"")+"F("+i+") = "+fn,TONES.brass);
    drawPill(svg,460,353,845,40,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    if(n>=2) {
        drawArrowSegment(svg,[252,211],[366,248],P.indigo);
        drawArrowSegment(svg,[668,211],[554,248],P.teal);
    }
    return svg;
}

export default {
    id: 509, title: "509. Fibonacci Number — Rolling recurrence",
    subtitle: "Carry the last two terms forward in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{key:"n",label:"Fibonacci index",type:"number",placeholder:"8"}],
    presets: [{name:"Eight steps",input:{n:8}},{name:"Zero",input:{n:0}},{name:"First sum",input:{n:2}}],
    randomInput() {return {n:6+Math.floor(Math.random()*18)};},
    code: `class Solution {
public:
    int fib(int n) {
        if (n < 2)
            return n;

        int f0 = 0;
        int f1 = 1;
        int fn = 0;

        // Form F(i) while both preceding terms are still available.
        for (int i = 2; i <= n; ++i)
        {
            fn = f0 + f1;
            f0 = f1;
            f1 = fn;
        }

        return fn;
    }
};`.split("\n"),
    trace({n}) {
        if(!Number.isInteger(n)||n<0||n>30)throw Error("n must be an integer Fibonacci index from 0 to 30.");
        const steps=[];
        function frame(i,f0,f1,fn) {
            const phase=i===n?"COMPLETE":"ADD";
            const note=n<2?"Base case. Return "+n+".":f0+" + "+f1+" = "+fn+(i===n?". Return "+fn+".":". Shift f1 into f0 and fn into f1.");
            const snap={n,i,f0,f1,fn,phase,note};
            steps.push({title:phase+" F("+i+")",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        if(n<2)frame(n,0,1,n);
        let f0=0,f1=1,fn=0;
        for(let i=2;i<=n;i++) {
            fn=f0+f1;
            frame(i,f0,f1,fn);
            f0=f1;f1=fn;
        }
        steps.at(-1).result=n<2?n:fn;
        return steps;
    }
};
