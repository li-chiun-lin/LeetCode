import { PALETTE as P, TONES, drawCard, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({n,rows,phase,note}) {
    const svg=createAtelierCanvas(920,465,note);
    drawAtelierHeader(svg,{title:"441. Arranging Coins",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,25,74,525,301);
    const used=rows*(rows+1)/2, first=Math.max(1,rows-8);
    for(let r=first;r<=rows+1;r++) {
        const y=102+27*(r-first), filled=r<=rows?r:Math.min(r,n-used);
        drawPill(svg,81,y,82,23,"Row "+r,TONES.neutral);
        if(r<=14) {
            for(let c=0;c<r;c++) svg.appendChild(svgEl("circle",{cx:151+c*27,cy:y,r:10,
                fill:c<filled?P.brass:P.cardInner,stroke:c<filled?P.brassBright:P.borderStrong}));
        } else {
            const w=350*r/(rows+1);
            drawCard(svg,144,y-9,w,18,P.borderStrong,1,P.cardInner,5);
            if(filled)drawCard(svg,144,y-9,w*filled/r,18,P.brass,1,P.brassBg,5);
            drawPill(svg,311,y,156,17,filled+" / "+r,TONES.neutral);
        }
    }
    drawCard(svg,569,74,326,301);
    drawPill(svg,732,112,266,31,"Available: "+n,TONES.teal);
    drawPill(svg,732,170,284,33,"Used: "+used,TONES.brass);
    drawPill(svg,732,228,284,33,"Remaining: "+(n-used),TONES.indigo);
    drawPill(svg,732,288,280,34,"Completed rows: "+rows,TONES.emerald);
    drawPill(svg,732,340,276,24,first>1?"Earlier rows omitted":"Next row shown at bottom",TONES.neutral);
    drawPill(svg,460,418,850,43,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 441,
    title: "441. Arranging Coins \u2014 Triangular numbers",
    subtitle: "Test triangular numbers in $O(\\sqrt n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "n", "label": "n", "type": "number", "placeholder": "5" }],
    presets: [{ "name": "Example 1", "input": { "n": 5 } },
        { "name": "Example 2", "input": { "n": 8 } },
        { "name": "Example 3", "input": { "n": 6 } }],
    randomInput() { return { n: 10 + Math.floor(Math.random() * 80) }; },
    code: [
        "class Solution {",
        "public:",
        "    int arrangeCoins(int n) {",
        "        long long i = 1;",
        "        long long twice = n * 2LL;",
        "",
        "        // Row i fits exactly when the first i rows need at most n coins.",
        "        while (twice >= i * (i + 1))",
        "            ++ i;",
        "",
        "        if (twice == i * (i + 1))",
        "            return i;",
        "",
        "        return i - 1;",
        "    }",
        "};"
    ],
    trace({n}) {
        if(!Number.isInteger(n)||n<1||n>2147483647)throw Error("n must be an integer from 1 to 2147483647.");
        const steps=[],twice=2*n;
        const stride=Math.max(1,Math.ceil(Math.sqrt(twice)/175));
        function frame(rows,phase,note) {
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg({n,rows,phase,note}));}}]});
        }
        let i=1;
        while(twice>=i*(i+1)) {
            if(i===1||i%stride===0)frame(i,"FITS",i+" x "+(i+1)+" <= "+twice+". Row "+i+" fits.");
            i++;
        }
        const result=twice===i*(i+1)?i:i-1;
        frame(result,"COMPLETE","Row "+i+" needs more coins. Return "+result+" complete rows.");
        steps.at(-1).result=result;
        return steps;
    }
};
