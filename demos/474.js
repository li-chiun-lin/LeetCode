import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({i,m,n,layer,phase,note,word,skip,take,cost}) {
    const svg=createAtelierCanvas(920,569,note);
    drawAtelierHeader(svg,{title:"474. Ones and Zeroes",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,283,99,496,31,"dp["+i+"]    rows = zeros    columns = ones",TONES.indigo);
    const dx=Math.min(66,448/layer[0].length),dy=Math.min(52,310/layer.length);
    const X=c=>304+(c-(layer[0].length-1)/2)*dx,Y=r=>324+(r-(layer.length-1)/2)*dy;
    layer.forEach((row,r)=>{
        drawPill(svg,X(0)-dx,Y(r),37,27,r,TONES.indigo);
        row.forEach((v,c)=>{
            if(!r)drawPill(svg,X(c),Y(0)-dy,37,27,c,TONES.indigo);
            drawPill(svg,X(c),Y(r),dx-5,dy-4,v<0?"-":v,r===m&&c===n?TONES.brass:v<0?TONES.neutral:TONES.teal);
        });
    });
    drawPill(svg,721,114,302,34,word?"strs["+i+"] = "+word:"Empty suffix",TONES.indigo);
    if(word) {
        drawPill(svg,721,163,302,32,"Cost ("+cost[0]+", "+cost[1]+")",TONES.neutral);
        drawPill(svg,721,229,324,38,"Skip ("+m+", "+n+") = "+skip,TONES.teal);
        drawPill(svg,721,301,324,38,take==null?"Take exceeds budget":"Take ("+(m-cost[0])+", "+(n-cost[1])+") = 1 + "+take,take==null?TONES.neutral:TONES.teal);
    }
    drawPill(svg,721,408,266,42,"dp["+i+"]["+m+"]["+n+"] = "+layer[m][n],TONES.brass);
    if(word) {
        drawArrowSegment(svg,[564,249],[550,357],P.teal);
        drawArrowSegment(svg,[550,357],[606,384],P.teal);
        if(take!=null)drawArrowSegment(svg,[763,325],[763,382],P.teal);
    }
    drawPill(svg,460,522,840,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 474,
    title: "474. Ones and Zeroes \u2014 Two resource knapsack",
    subtitle: "Memoize skip and take across two budgets in $O(L+s(m+1)(n+1))$ time and $O(s(m+1)(n+1))$ space.",
    stageOnly: true,
    fields: [{ "key": "strs", "label": "strs", "type": "text", "placeholder": "10,0001,111001,1,0" },
        { "key": "m", "label": "m", "type": "number", "placeholder": "5" },
        { "key": "n", "label": "n", "type": "number", "placeholder": "3" }],
    presets: [{ "name": "Example 1", "input": { "strs": "10,0001,111001,1,0", "m": 5, "n": 3 } },
        { "name": "Example 2", "input": { "strs": "10,0,1", "m": 1, "n": 1 } },
        { "name": "Example 3", "input": { "strs": "111,000", "m": 1, "n": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { strs: "10,0,1,000,11", m: 1 + r(5), n: 1 + r(4) };
    },
    code: [
        "class Solution {",
        "    int dfs(vector<vector<int>> &counts, int i, int m, int n, vector<vector<vector<int>>> &dp)",
        "    {",
        "        // An exhausted suffix contributes nothing, regardless of unused capacity.",
        "        if (i >= counts.size())",
        "            return 0;",
        "",
        "        if (dp[i][m][n] != -1)",
        "            return dp[i][m][n];",
        "",
        "        if (m >= counts[i][0] && n >= counts[i][1])",
        "            return dp[i][m][n] = max(",
        "                dfs(counts, i + 1, m - counts[i][0], n - counts[i][1], dp) + 1,",
        "                dfs(counts, i + 1, m, n, dp));",
        "        else",
        "            return dp[i][m][n] = dfs(counts, i + 1, m, n, dp);",
        "    }",
        "",
        "public:",
        "    int findMaxForm(vector<string>& strs, int m, int n) {",
        "        int s = strs.size();",
        "        vector<vector<int>> counts(s, vector<int>(2));",
        "        vector<vector<vector<int>>> dp(s, vector<vector<int>>(m + 1, vector<int>(n + 1, -1)));",
        "",
        "        for (int i = 0; i < strs.size(); ++i)",
        "            for (char c : strs[i])",
        "                ++ counts[i][c == '1'];",
        "",
        "        return dfs(counts, 0, m, n, dp);",
        "    }",
        "};"
    ],
    trace({strs,m,n}) {
        const words=typeof strs==="string"?strs.split(",").map(s=>s.trim()):[];
        if(!words.length||words.length>12||words.some(w=>!/^[01]{1,12}$/.test(w)))
            throw Error("strs needs 1 to 12 comma-separated binary strings of 1 to 12 digits each.");
        for(const [key,budget] of Object.entries({m,n}))
            if(!Number.isInteger(budget)||budget<0||budget>8)throw Error(key+" must be an integer budget from 0 to 8.");
        const counts=words.map(w=>[w.split("0").length-1,w.split("1").length-1]);
        const dp=Array.from({length:words.length+1},(_,i)=>Array.from({length:m+1},()=>Array(n+1).fill(i===words.length?0:-1)));
        const steps=[];
        function display(i,a,b,phase,note) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const cost=counts[i],next=dp[i+1];
            const snap={i,m:a,n:b,phase,note,layer:dp[i].map(row=>row.slice()),word:words[i],cost,
                skip:next?.[a][b],take:cost&&next[a-cost[0]]?.[b-cost[1]]};
            steps.push({title:phase+" at index "+i,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(i,a,b) {
            if(i===words.length) {
                display(i,a,b,"BASE","No strings remain. Return 0 for any remaining budgets.");
                return 0;
            }
            if(dp[i][a][b]!==-1) {
                display(i,a,b,"REUSE","This suffix and budget pair is already cached.");
                return dp[i][a][b];
            }
            const [z,o]=counts[i],fits=a>=z&&b>=o;
            const take=fits?1+dfs(i+1,a-z,b-o):0;
            const skip=dfs(i+1,a,b);
            dp[i][a][b]=Math.max(take,skip);
            display(i,a,b,"STORE",fits?"Compare taking "+take+" with skipping "+skip+". Cache the larger size.":"Only skipping fits. Cache "+skip+".");
            return dp[i][a][b];
        }
        const result=dfs(0,m,n);
        display(0,m,n,"COMPLETE","Largest feasible subset size = "+result);
        steps.at(-1).result=result;
        return steps;
    }
};
