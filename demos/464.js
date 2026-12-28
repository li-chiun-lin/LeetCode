import {TONES, PALETTE as P, drawCard, drawPill, drawAtelierHeader, drawArrowSegment, createAtelierCanvas} from "../site/atelier_svg.js";

function renderSvg({limit,select,choice,target,phase,note,entries}) {
    const svg=createAtelierCanvas(920,516,note);
    drawAtelierHeader(svg,{title:"464. Can I Win",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,23,72,874,101);
    const pitch=Math.min(75,830/limit);
    for(let i=1;i<=limit;i++) {
        const x=460+pitch*(i-(limit+1)/2);
        drawPill(svg,x,110,pitch-4,33,i,choice===i?TONES.brass:select&(1<<(i-1))?TONES.indigo:TONES.neutral);
    }
    drawPill(svg,460,151,653,24,"Purple: used    Gold: candidate    Remaining target: "+target,TONES.neutral);
    drawCard(svg,23,192,874,243);
    const bits=v=>v.toString(2).padStart(limit,"0");
    drawPill(svg,222,221,324,27,"Selected mask   "+bits(select),TONES.indigo);
    drawPill(svg,675,221,347,27,choice?"Opponent mask   "+bits(select|(1<<(choice-1))):"No move selected",TONES.teal);
    if(choice)drawArrowSegment(svg,[391,221],[495,221],P.brass);
    drawPill(svg,460,261,594,26,"Memo table   /   W = winning, L = losing, ? = unresolved",TONES.neutral);
    entries.forEach(([mask,v],j)=>{
        const x=137+215*(j%4),y=302+43*Math.floor(j/4);
        drawPill(svg,x,y,202,34,bits(mask)+"   "+(v===1?"W":v===-1?"L":"?"),
            mask===select?TONES.brass:v===1?TONES.emerald:v===-1?TONES.crimson:TONES.neutral);
    });
    drawPill(svg,460,475,850,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 464,
    title: "464. Can I Win \u2014 Winning subsets",
    subtitle: "Find a move that leaves a losing mask for the opponent in $O(n2^n)$ time and $O(2^n)$ space.",
    stageOnly: true,
    fields: [{ "key": "maxChoosableInteger", "label": "maxChoosableInteger", "type": "number", "placeholder": "5" },
        { "key": "desiredTotal", "label": "desiredTotal", "type": "number", "placeholder": "6" }],
    presets: [{ "name": "Example 1", "input": { "maxChoosableInteger": 5, "desiredTotal": 6 } },
        { "name": "Example 2", "input": { "maxChoosableInteger": 4, "desiredTotal": 4 } },
        { "name": "Example 3", "input": { "maxChoosableInteger": 3, "desiredTotal": 8 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { maxChoosableInteger: 6, desiredTotal: 7+r(12) };
    },
    code: [
        "class Solution {",
        "public:",
        "    bool next(int limit, int target, int select, vector<int> &dp)",
        "    {",
        "        // If the previous move reached the target, the current player has lost.",
        "        if (target <= 0)",
        "            return false;",
        "",
        "        if (dp[select])",
        "            return dp[select] == 1;",
        "",
        "        for (int i = 1, bit = 1; i <= limit; ++i, bit <<= 1)",
        "        {",
        "            if ((bit & select) == 0 && ! next(limit, target - i, select | bit, dp))",
        "            {",
        "                dp[select] = 1;",
        "                return true;",
        "            }",
        "        }",
        "",
        "        dp[select] = -1;",
        "        return false;",
        "    }",
        "",
        "    bool canIWin(int maxChoosableInteger, int desiredTotal) {",
        "        if (desiredTotal <= 0)",
        "            return true;",
        "",
        "        int sum = (1+maxChoosableInteger)*maxChoosableInteger/2;",
        "        if(sum < desiredTotal)",
        "            return false;",
        "",
        "        vector<int> dp(1 << maxChoosableInteger);",
        "",
        "        return next(maxChoosableInteger, desiredTotal, 0, dp);",
        "    }",
        "};"
    ],
    trace({maxChoosableInteger:limit,desiredTotal}) {
        if(!Number.isInteger(limit)||limit<1||limit>20)throw Error("maxChoosableInteger must be between 1 and 20.");
        if(!Number.isInteger(desiredTotal)||desiredTotal<0||desiredTotal>300)throw Error("desiredTotal must be an integer from 0 to 300.");
        const dp=new Int8Array(1<<limit),recent=[],steps=[];
        let winningMove=0;
        function frame(select,target,choice,phase,note) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const child=choice?select|(1<<(choice-1)):select;
            const masks=[...new Set([select,...(choice?[child]:[]),...recent])].slice(0,12);
            const entries=masks.map(m=>[m,choice&&m===child&&choice>=target?-1:dp[m]]);
            const snap={select,target,choice,limit,phase,note,entries};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function next(target,select) {
            if(target<=0)return false;
            if(dp[select])return dp[select]===1;
            for(let i=1,bit=1;i<=limit;i++,bit<<=1) {
                if(select&bit)continue;
                if(!next(target-i,select|bit)) {
                    dp[select]=1;
                    if(!select)winningMove=i;
                    if(steps.length<179) {
                        recent.unshift(select);
                        frame(select,target,i,"WIN","Choosing "+i+" leaves a losing position for the opponent.");
                    }
                    return true;
                }
                if(steps.length<179)frame(select,target,i,"TRY","After choosing "+i+" the opponent can force a win.");
            }
            dp[select]=-1;
            if(steps.length<179) {
                recent.unshift(select);
                frame(select,target,0,"LOSS","Every legal move gives the opponent a win.");
            }
            return false;
        }
        const sum=limit*(limit+1)/2;
        const result=desiredTotal<=0||sum>=desiredTotal&&next(desiredTotal,0);
        frame(0,desiredTotal,winningMove,"COMPLETE",!desiredTotal?"Target already reached. Return true.":
            sum<desiredTotal?"Even all numbers sum to only "+sum+". Return false.":
            result?"Return true. Open with "+winningMove+".":"Return false. No first move forces a win.");
        steps.at(-1).result=result;
        return steps;
    }
};
