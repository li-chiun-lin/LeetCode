import {TONES, PALETTE as P, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({amount,coins,dp,i,j,phase,note,old}) {
    const svg=createAtelierCanvas(920,437,note);
    drawAtelierHeader(svg,{title:"518. Coin Change II",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    coins.forEach((v,k)=>{
        const cx=460+(k-(coins.length-1)/2)*87,tone=k===i?TONES.brass:k<i?TONES.teal:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx,cy:107,r:27,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:112,fill:tone.fg,"text-anchor":"middle","font-size":13},v));
    });
    const pitch=Math.min(97,849/dp.length),x=k=>460+(k-amount/2)*pitch;
    const source=phase==="ADD"?j-coins[i]:-1;
    dp.forEach((v,k)=>{
        drawPill(svg,x(k),245,pitch-4,41,v,k===j?TONES.brass:k===source?TONES.teal:k===0?TONES.emerald:TONES.indigo);
        drawPill(svg,x(k),291,pitch-7,24,k,TONES.neutral);
    });
    if(phase==="ADD") {
        svg.appendChild(svgEl("path",{d:"M"+x(source)+" 220 V173 H"+x(j)+" V195",stroke:P.teal,"stroke-width":2,fill:"none"}));
        drawArrowSegment(svg,[x(j),195],[x(j),220],P.teal);
    }
    drawPill(svg,460,336,655,31,phase==="ADD"?"dp["+j+"] = "+old+" + dp["+source+"] = "+dp[j]:"Ways by amount    |    target = "+amount,TONES.teal);
    drawPill(svg,460,391,850,38,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 518, title: "518. Coin Change II — Ascending amounts",
    subtitle: "Count unordered combinations by denomination in $O((n+1)(A+1))$ time and $O(A+1)$ space.",
    stageOnly: true,
    fields: [{key:"amount",label:"Target amount",type:"number",placeholder:"5"},{key:"coins",label:"Denominations",type:"array",placeholder:"1,2,5"}],
    presets: [{name:"Four combinations",input:{amount:5,coins:[1,2,5]}},{name:"Unreachable",input:{amount:3,coins:[2]}},{name:"Empty combination",input:{amount:0,coins:[2,5]}}],
    randomInput() {return {amount:7+Math.floor(Math.random()*8),coins:[1,2,3+Math.floor(Math.random()*4),7]};},
    code: `class Solution {
public:
    int change(int amount, vector<int>& coins) {
        int n = coins.size();
        vector<int> dp(amount + 1);

        dp[0] = 1;

        // Ascending amounts let this coin contribute more than once.
        for (int i = 0; i < n; ++i)
            for (int j = coins[i]; j <= amount; ++j)
                dp[j] += dp[j - coins[i]];

        return dp[amount];
    }
};`.split("\n"),
    trace({amount,coins}) {
        if(!Number.isInteger(amount)||amount<0||amount>16)throw Error("amount must be an integer from 0 to 16.");
        if(!Array.isArray(coins)||!coins.length||coins.length>8||coins.some(c=>!Number.isInteger(c)||c<1||c>5000))
            throw Error("coins needs 1 to 8 denominations between 1 and 5000.");
        if(new Set(coins).size!==coins.length)throw Error("Use each denomination only once in coins.");
        const dp=Array(amount+1).fill(0),steps=[];
        function show(phase,i,j,note,old) {
            const snap={phase,i,j,note,old,amount,coins,dp:dp.slice()};
            steps.push({title:phase+" at amount "+j,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        dp[0]=1;
        show("BASE",-1,0,"One empty combination makes zero.");
        for(let i=0;i<coins.length;i++) {
            const c=coins[i];
            if(c>amount)show("SKIP",i,amount,"Coin "+c+" exceeds the target. No cells change.");
            for(let j=c;j<=amount;j++) {
                const old=dp[j];
                dp[j]+=dp[j-c];
                show("ADD",i,j,"Append coin "+c+" to each of the "+dp[j-c]+" combinations making "+(j-c)+".",old);
            }
        }
        show("COMPLETE",coins.length,amount,"Return dp["+amount+"] = "+dp[amount]+" combinations.");
        steps.at(-1).result=dp[amount];
        return steps;
    }
};
