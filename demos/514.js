import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({ring,key,u,v,k,dp,phase,note,route}) {
    const svg=createAtelierCanvas(920,561,note),n=ring.length;
    drawAtelierHeader(svg,{title:"514. Freedom Trail",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const angle=j=>2*Math.PI*(j-u)/n-Math.PI/2;
    const point=(j,r)=>[217+r*Math.cos(angle(j)),266+r*Math.sin(angle(j))];
    svg.appendChild(svgEl("circle",{cx:217,cy:266,r:144,stroke:P.borderStrong,"stroke-width":5,fill:P.card}));
    [...ring].forEach((c,j)=>{
        drawPill(svg,...point(j,144),48,39,c,j===v?TONES.brass:j===u?TONES.teal:TONES.indigo);
        drawPill(svg,...point(j,102),28,22,j,TONES.neutral);
    });
    drawPill(svg,217,251,147,28,"Aligned = "+u,TONES.teal);
    drawPill(svg,217,286,147,27,v==null?"Press complete":"Turn "+Math.min(Math.abs(u-v),n-Math.abs(u-v))+" steps",TONES.brass);
    const dx=Math.min(59,389/key.length),dy=Math.min(39,264/n);
    const x=j=>683+(j-(key.length-1)/2)*dx,y=i=>282+(i-(n-1)/2)*dy;
    drawPill(svg,665,91,421,28,"dp[u][k]    ring index / key character",TONES.indigo);
    [...key].forEach((c,j)=>drawPill(svg,x(j),127,dx-4,26,c,j===k?TONES.brass:TONES.indigo));
    dp.forEach((row,i)=>{
        drawPill(svg,454,y(i),52,dy-3,i+" / "+ring[i],i===u?TONES.teal:TONES.neutral);
        row.forEach((value,j)=>drawPill(svg,x(j),y(i),dx-4,dy-3,value||"-",
            i===u&&j===k?TONES.brass:i===v&&j===k+1?TONES.teal:route[j]===i?TONES.emerald:TONES.neutral));
    });
    drawPill(svg,460,456,837,29,route.length?"Optimal press indices    "+route.slice(1).join(" -> "):"Each press adds one step after rotation.",TONES.teal);
    drawPill(svg,460,510,856,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    drawArrowSegment(svg,[217,70],[217,99],P.brass);
    if(v!=null&&v!==u) {
        const clockwise=(v-u+n)%n<=n/2;
        const [a,b]=point(u,177),[c,d]=point(v,177);
        svg.appendChild(svgEl("path",{d:"M"+a+" "+b+" A177 177 0 0 "+Number(clockwise)+" "+c+" "+d,stroke:P.brass,"stroke-width":3,fill:"none"}));
        drawArrowSegment(svg,[c,d],point(v,169),P.brass);
    }
    return svg;
}

export default {
    id: 514, title: "514. Freedom Trail — Ring and suffix costs",
    subtitle: "Try every matching position and memoize suffix costs in $O(mn^2)$ time and $O(mn)$ space.",
    stageOnly: true,
    fields: [{key:"ring",label:"Ring",type:"text",placeholder:"godding"},{key:"key",label:"Key",type:"text",placeholder:"gd"}],
    presets: [{name:"Repeated d",input:{ring:"godding",key:"gd"}},{name:"Wraparound",input:{ring:"abcde",key:"eab"}},{name:"Reuse states",input:{ring:"abacaba",key:"baa"}}],
    randomInput() {
        const ring="aba"+Array.from({length:5},()=>"abcd"[Math.floor(Math.random()*4)]).join("");
        return {ring,key:"a"+ring[6]+ring[3]+"ba"};
    },
    code: `class Solution {
    int dfs(map<char, vector<int>>& idx, int n, string& key, int k, int u, vector<vector<int>>& dp)
    {
        int m = key.size();

        if (k == m)
            return 0;

        if (dp[u][k])
            return dp[u][k];

        int best = INT_MAX;

        for (int v : idx[key[k]])
        {
            int suffix = dfs(idx, n, key, k + 1, v, dp);
            int distance = abs(u - v);

            best = min(best, suffix + min(distance, n - distance));
        }

        // Every candidate needs one press after the rotation.
        return dp[u][k] = best + 1;
    }

public:
    int findRotateSteps(string ring, string key) {
        int n = ring.size();
        int m = key.size();
        vector<vector<int>> dp(n, vector<int>(m));
        map<char, vector<int>> idx;

        for (int i = 0; i < n; ++i)
            idx[ring[i]].push_back(i);

        return dfs(idx, n, key, 0, 0, dp);
    }
};`.split("\n"),
    trace({ring,key}) {
        if(typeof ring!=="string"||!/^[a-z]{1,10}$/.test(ring))throw Error("ring must have 1 to 10 lowercase English letters.");
        if(typeof key!=="string"||!/^[a-z]{1,8}$/.test(key))throw Error("key must have 1 to 8 lowercase English letters.");
        for(const c of key)if(!ring.includes(c))throw Error("The key letter "+c+" is missing from ring.");
        const n=ring.length,m=key.length,idx=new Map(),steps=[];
        const dp=Array.from({length:n},()=>Array(m).fill(0)),choices=dp.map(row=>row.slice());
        for(let i=0;i<n;i++) {
            if(!idx.has(ring[i]))idx.set(ring[i],[]);
            idx.get(ring[i]).push(i);
        }
        function show(k,u,v,phase,note,route=[]) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const snap={k,u,v,ring,key,phase,note,route,dp:dp.map(row=>row.slice())};
            steps.push({title:phase+" at ("+u+", "+k+")",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(k,u) {
            if(k===m){show(k,u,null,"BASE","No characters left. Return zero.");return 0;}
            if(dp[u][k]) {
                show(k,u,choices[u][k],"REUSE","Reuse the cached suffix cost "+dp[u][k]+".");
                return dp[u][k];
            }
            let best=Infinity;
            for(const v of idx.get(key[k])) {
                show(k,u,v,"TRY","Align "+key[k]+" at index "+v+" and solve the next suffix.");
                const suffix=dfs(k+1,v),distance=Math.abs(u-v),turn=Math.min(distance,n-distance);
                if(suffix+turn<best){best=suffix+turn;choices[u][k]=v;}
                show(k,u,v,"COMPARE","Rotation "+turn+" + suffix "+suffix+". Best before pressing = "+best+".");
            }
            dp[u][k]=best+1;
            show(k,u,choices[u][k],"STORE","Include one button press. Store "+(best+1)+" steps.");
            return dp[u][k];
        }
        const result=dfs(0,0),route=[0];
        for(let k=0;k<m;k++)route.push(choices[route[k]][k]);
        show(0,0,route[1],"COMPLETE","Return "+result+" steps for "+key+", including "+m+" presses.",route);
        steps.at(-1).result=result;
        return steps;
    }
};
