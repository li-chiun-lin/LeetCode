import {TONES, PALETTE as P, drawAtelierHeader, drawPill, createAtelierCanvas, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({s,l,r,table,phase,note,sources,value}) {
    const svg=createAtelierCanvas(920,570,note),n=s.length;
    drawAtelierHeader(svg,{title:"516. Longest Palindromic Subsequence",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(62,814/n),pos=i=>460+pitch*(i-(n-1)/2);
    [...s].forEach((c,i)=>drawPill(svg,pos(i),112,pitch-5,32,c,i===l||i===r?TONES.brass:i>l&&i<r?TONES.indigo:TONES.neutral));
    if(l<r)svg.appendChild(svgEl("path",{d:"M"+pos(l)+" 92 V76 H"+pos(r)+" V92",stroke:s[l]===s[r]?P.teal:P.crimson,fill:"none","stroke-width":2}));
    const w=Math.min(67,475/n),h=Math.min(47,293/n),X=j=>299+(j-(n-1)/2)*w,Y=i=>333+(i-(n-1)/2)*h;
    table.forEach((row,i)=>{
        drawPill(svg,X(i),161,w-4,25,i+" "+s[i],i===r?TONES.brass:TONES.indigo);
        drawPill(svg,34,Y(i),41,h-4,i+" "+s[i],i===l?TONES.brass:TONES.indigo);
        row.forEach((v,j)=>{
            if(i>j+1)return;
            const source=sources.some(([a,b])=>a===i&&b===j);
            drawPill(svg,X(j),Y(i),w-5,h-4,i>j?0:v??"-",
                i===l&&j===r?TONES.brass:source?TONES.teal:v==null?TONES.neutral:TONES.indigo);
        });
    });
    drawPill(svg,725,183,317,32,"Interval ["+l+", "+r+"]",TONES.indigo);
    sources.forEach(([a,b],i)=>drawPill(svg,725,250+i*56,291,35,"["+a+", "+b+"] = "+(a>b?0:table[a][b]),TONES.teal));
    drawPill(svg,725,397,296,44,"Length = "+value,TONES.brass);
    drawPill(svg,725,455,302,27,"Below diagonal = empty interval",TONES.neutral);
    drawPill(svg,460,520,858,43,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    if(sources.length)drawArrowSegment(svg,[725,sources.length===1?273:330],[725,370],P.teal);
    return svg;
}

function solve(s,recursive) {
    if(typeof s!=="string"||!/^[a-z]{1,10}$/.test(s))throw Error("s must contain 1 to 10 lowercase English letters.");
    const n=s.length,dp=Array.from({length:n},()=>Array(n).fill(0)),steps=[];
    const table=dp.map(row=>row.map(()=>null));
    function show(l,r,value,phase,note) {
        if(l<=r)table[l][r]=value;
        const sources=l>=r?[]:s[l]===s[r]?[[l+1,r-1]]:[[l+1,r],[l,r-1]];
        const snap={s,l,r,phase,note,sources,value,table:table.map(row=>row.slice())};
        steps.push({title:phase+" ["+l+", "+r+"]",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        return value;
    }
    function fill(l,r,read) {
        if(s[l]===s[r]) {
            dp[l][r]=read(l+1,r-1)+2;
            return show(l,r,dp[l][r],"MATCH","Both endpoints are "+s[l]+". Add two to the inner length.");
        }
        const skipLeft=read(l+1,r),skipRight=read(l,r-1);
        dp[l][r]=Math.max(skipLeft,skipRight);
        return show(l,r,dp[l][r],"SKIP","Different endpoints. Keep max("+skipLeft+", "+skipRight+").");
    }
    function rec(l,r) {
        if(l>r)return show(l,r,0,"EMPTY","The endpoints crossed. Return zero.");
        if(l===r)return show(l,r,1,"BASE","One character forms a palindrome.");
        if(dp[l][r])return show(l,r,dp[l][r],"REUSE","Reuse the previously computed interval.");
        return fill(l,r,rec);
    }
    let result;
    if(recursive)result=rec(0,n-1);
    else {
        for(let l=n-1;l>=0;--l) {
            dp[l][l]=1;
            show(l,l,1,"BASE","Initialize the diagonal for "+s[l]+".");
            for(let r=l+1;r<n;++r)fill(l,r,(a,b)=>dp[a][b]);
        }
        result=dp[0][n-1];
    }
    show(0,n-1,result,"COMPLETE","The longest palindromic subsequence has length "+result+".");
    steps.at(-1).result=result;
    return steps;
}

export default {
    id: 516, title: "516. Longest Palindromic Subsequence — Interval DP",
    subtitle: "Compare matching and skipped endpoints in $O(n^2)$ time and space.",
    stageOnly: true,
    fields: [{key:"s",label:"Lowercase string",type:"text",placeholder:"bbbab"}],
    presets: [{name:"Skip an interior letter",input:{s:"bbbab"}},{name:"Adjacent pair",input:{s:"cbbd"}},{name:"Distinct endpoints",input:{s:"abcde"}}],
    randomInput() {return {s:"a"+Array.from({length:6},()=>"abcd"[Math.floor(Math.random()*4)]).join("")+"b"};},
    approaches: [{
        name:"Memoized recursion",subtitle:"Visit needed intervals and cache their lengths in $O(n^2)$ time and space.",
        code: `class Solution {
public:
    int rec(string &s, int l, int r, vector<vector<int>> &dp)
    {
        if (l > r)
            return 0;

        if (l == r)
            return 1;

        if (dp[l][r])
            return dp[l][r];

        // Matching endpoints can surround the best inner subsequence.
        if (s[l] == s[r])
        {
            dp[l][r] = rec(s, l + 1, r - 1, dp) + 2;
        }
        else
        {
            int skipLeft = rec(s, l + 1, r, dp);
            int skipRight = rec(s, l, r - 1, dp);
            dp[l][r] = max(skipLeft, skipRight);
        }

        return dp[l][r];
    }

    int longestPalindromeSubseq(string s) {
        int n = s.size();
        vector<vector<int>> dp(n, vector<int>(n));

        return rec(s, 0, n - 1, dp);
    }
};`.split("\n"),
        trace({s}) {return solve(s,true);}
    },{
        name:"Bottom-up intervals",subtitle:"Fill each row from the diagonal rightward in $O(n^2)$ time and space.",
        code: `class Solution {
public:
    int longestPalindromeSubseq(string s) {
        int n = s.size();
        vector<vector<int>> dp(n, vector<int>(n));

        // Fill row l only after row l + 1 is available.
        for (int l = n - 1; l >= 0; --l)
        {
            dp[l][l] = 1;

            for (int r = l + 1; r < n; ++r)
            {
                if (s[l] == s[r])
                    dp[l][r] = dp[l + 1][r - 1] + 2;
                else
                    dp[l][r] = max(dp[l + 1][r], dp[l][r - 1]);
            }
        }

        return dp[0][n - 1];
    }
};`.split("\n"),
        trace({s}) {return solve(s,false);}
    }]
};
