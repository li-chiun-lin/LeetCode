import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({nums,table,l,r,offset,score,phase,note,children}) {
    const svg=createAtelierCanvas(920,577,note),n=nums.length;
    drawAtelierHeader(svg,{title:"486. Predict the Winner",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const w=Math.min(78,850/n);
    nums.forEach((v,i)=>drawPill(svg,460+w*(i-(n-1)/2),102,w-4,34,v,i===l||i===r?TONES.brass:i>l&&i<r?TONES.indigo:TONES.neutral));
    const dx=Math.min(86,502/n),dy=Math.min(54,302/n);
    const X=j=>309+dx*(j-(n-1)/2),Y=i=>344+dy*(i-(n-1)/2);
    drawPill(svg,307,147,468,26,offset?"Padded dp    row = l + 2    column = r + 2":"DFS scores    row = l    column = r",TONES.indigo);
    table.forEach((row,i)=>{
        drawPill(svg,X(0)-dx/2-16,Y(i),28,24,i+offset,TONES.indigo);
        drawPill(svg,X(i),Y(0)-dy/2-15,28,24,i+offset,TONES.indigo);
        row.forEach((v,j)=>{
            if(i>j)return;
            const source=children&&i>=l&&j<=r&&j-i===r-l-2;
            drawPill(svg,X(j),Y(i),dx-4,dy-4,v??"-",i===l&&j===r?TONES.brass:source?TONES.teal:v==null?TONES.neutral:TONES.indigo);
        });
    });
    drawPill(svg,738,185,292,31,"Interval ["+l+", "+r+"]",TONES.indigo);
    if(children){
        const [a,b,c]=children;
        drawPill(svg,738,249,312,36,"Left    "+nums[l]+" + min("+a+", "+b+")",TONES.teal);
        drawPill(svg,738,311,312,36,"Right   "+nums[r]+" + min("+c+", "+b+")",TONES.teal);
    }
    drawPill(svg,738,403,248,39,"Guaranteed score = "+score,TONES.brass);
    drawPill(svg,738,461,282,27,"Empty intervals score 0",TONES.neutral);
    if(children) {
        drawArrowSegment(svg,[575,249],[575,354],P.teal,{headLen:0});
        drawArrowSegment(svg,[575,354],[615,383],P.teal);
        drawArrowSegment(svg,[802,333],[802,378],P.teal);
    }
    drawPill(svg,460,533,855,40,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

function predict(nums,padded) {
    if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(x=>!Number.isInteger(x)||x<0||x>1e7))
        throw Error("nums must contain 1 to 10 integers between 0 and 10000000.");
    const n=nums.length,total=nums.reduce((a,b)=>a+b),offset=padded?2:0,steps=[];
    const dp=Array.from({length:n+2*offset},()=>Array(n+2*offset).fill(0));
    const table=Array.from({length:n},()=>Array(n).fill(null));
    function show(l,r,score,phase,note,children) {
        if(l<=r)table[l][r]=score;
        if(phase!=="COMPLETE"&&steps.length>=179)return;
        const snap={nums,offset,l,r,score,phase,note,children,table:table.map(row=>row.slice())};
        steps.push({title:phase+" ["+l+", "+r+"]",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
    }
    function store(l,r,a,b,c,otherMiddle=b) {
        const first=nums[l]+Math.min(a,b),last=nums[r]+Math.min(c,otherMiddle);
        const score=Math.max(first,last);
        dp[l+offset][r+offset]=score;
        show(l,r,score,"COMPARE","Choose max("+first+", "+last+") after the opponent's reply.",[a,b,c]);
        return score;
    }
    function dfs(l,r) {
        if(l>r)return 0;
        if(l===r) {
            show(l,r,nums[l],"BASE","Only one endpoint remains. Take "+nums[l]+".");
            return nums[l];
        }
        if(dp[l][r]) {
            show(l,r,dp[l][r],"REUSE","Reuse the nonzero score for this interval.");
            return dp[l][r];
        }
        // Each endpoint expression calls the shared middle interval independently.
        return store(l,r,dfs(l+2,r),dfs(l+1,r-1),dfs(l,r-2),dfs(l+1,r-1));
    }
    let score;
    if(padded) {
        for(let i=0;i<n;i++) {
            dp[i+2][i+2]=nums[i];
            show(i,i,nums[i],"BASE","Initialize the diagonal at index "+(i+2)+".");
        }
        for(let l=n-1;l>=0;--l)
            for(let r=l+1;r<n;++r)
                store(l,r,dp[l+4][r+2],dp[l+3][r+1],dp[l+2][r]);
        score=dp[2][n+1];
    } else score=dfs(0,n-1);
    const result=score*2>=total;
    const read=(i,j)=>i>j?0:table[i][j];
    show(0,n-1,score,"COMPLETE","2 * "+score+(result?" >= ":" < ")+total+". Return "+result+".",
        n>1?[read(2,n-1),read(1,n-2),read(0,n-3)]:null);
    steps.at(-1).result=result;
    return steps;
}

export default {
    id: 486,
    title: "486. Predict the Winner \u2014 Recursive minimax",
    subtitle: "Compare guaranteed endpoint scores with $O(n^2)$ storage using recursion or a quadratic interval table.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 5, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 5, 2] } },
        { "name": "Example 2", "input": { "nums": [1, 5, 233, 7] } },
        { "name": "Example 3", "input": { "nums": [0, 0] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(7) };
    },
    approaches: [{ name: "Recursive minimax",
            subtitle: "Memoize nonzero scores in $O(n^2)$ space. Repeated zero scores can take $O(2^n)$ time.",
            code: [
                "class Solution {",
                "    int dfs(vector<int>& nums, int l, int r, vector<vector<int>>& dp)",
                "    {",
                "        // Taking the last pair can leave an empty interval.",
                "        if (l > r)",
                "            return 0;",
                "",
                "        if (l == r)",
                "            return nums[l];",
                "",
                "        if (dp[l][r])",
                "            return dp[l][r];",
                "",
                "        // After taking the left value, assume the opponent leaves the worse interval.",
                "        int first = min(dfs(nums, l + 2, r, dp), dfs(nums, l + 1, r - 1, dp)) + nums[l];",
                "        // Taking the right value changes the two possible remaining intervals.",
                "        int last = min(dfs(nums, l, r - 2, dp), dfs(nums, l + 1, r - 1, dp)) + nums[r];",
                "",
                "        return dp[l][r] = max(first, last);",
                "    }",
                "public:",
                "    bool PredictTheWinner(vector<int>& nums) {",
                "        int n = nums.size();",
                "        int total = accumulate(begin(nums), end(nums), 0);",
                "        vector<vector<int>> dp(n, vector<int>(n));",
                "        int score = dfs(nums, 0, n - 1, dp);",
                "",
                "        return score * 2 >= total;",
                "    }",
                "};"
            ],
            trace({nums}) { return predict(nums,false); } }, { name: "Padded interval table",
            subtitle: "Fill intervals from shorter dependencies using zero padding in $O(n^2)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    bool PredictTheWinner(vector<int>& nums) {",
                "        int n = nums.size();",
                "        int total = accumulate(begin(nums), end(nums), 0);",
                "        vector<vector<int>> dp(n + 4, vector<int>(n + 4));",
                "",
                "        // Offset indices by two so empty intervals read as zero in the padding.",
                "        for (int i = 0; i < n; ++i)",
                "            dp[i + 2][i + 2] = nums[i];",
                "",
                "        for (int l = n - 1; l >= 0; --l)",
                "            for (int r = l + 1; r < n; ++r)",
                "            {",
                "                dp[l + 2][r + 2] = max(",
                "                    min(dp[l + 4][r + 2], dp[l + 3][r + 1]) + nums[l],",
                "                    min(dp[l + 2][r]    , dp[l + 3][r + 1]) + nums[r]",
                "                );",
                "            }",
                "",
                "        return dp[2][n + 1] * 2 >= total;",
                "    }",
                "};"
            ],
            trace({nums}) { return predict(nums,true); }
        }]
};
