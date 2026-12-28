import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({d,low,high,mid,sum,note,phase,powers}) {
    const svg=createAtelierCanvas(920,456,note);
    drawAtelierHeader(svg,{title:"483. Smallest Good Base",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const x=high===low?460:165+590*Number(mid-low)/Number(high-low);
    drawPill(svg,460,102,450,32,"Exponent "+d+"    |    "+(d+1)+" digits equal to one",TONES.indigo);
    svg.appendChild(svgEl("path",{d:"M165 183 H755",stroke:P.indigo,"stroke-width":4}));
    drawPill(svg,165,210,282,30,"low = "+low,TONES.teal);
    drawPill(svg,755,210,282,30,"high = "+high,TONES.teal);
    drawPill(svg,x,140,274,31,"mid = "+mid,TONES.brass);
    drawArrowSegment(svg,[x,158],[x,183],P.brass);
    const width=Math.min(85,840/powers.length);
    powers.forEach((v,i)=>{
        const h=Math.max(3,82*Math.log1p(Number(v))/Math.log1p(Number(powers.at(-1))));
        const cx=460+(i-d/2)*width;
        svg.appendChild(svgEl("rect",{x:cx-width*.4,y:321-h,width:width*.8,height:h,rx:2,fill:P.teal}));
        if(d<=16||i%5===0)svg.appendChild(svgEl("text",{x:cx,y:338,fill:P.text,"font-size":11,"text-anchor":"middle"},i));
    });
    drawPill(svg,460,365,612,26,"Powers by exponent (log scale)     sum = "+sum,TONES.indigo);
    drawPill(svg,460,410,850,38,note,phase==="COMPLETE"?TONES.emerald:TONES.brass);
    return svg;
}

export default {
    id: 483,
    title: "483. Smallest Good Base \u2014 Geometric sum search",
    subtitle: "Binary search bases for decreasing exponents in $O(\\log n)$ time and $O(1)$ space for fixed-width integers.",
    stageOnly: true,
    fields: [{ "key": "n", "label": "n", "type": "text", "placeholder": "13" }],
    presets: [{ "name": "Example 1", "input": { "n": "13" } },
        { "name": "Example 2", "input": { "n": "4681" } },
        { "name": "Example 3", "input": { "n": "3" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const base=3+r(10),digits=3+r(4);
        return { n: String((base**digits-1)/(base-1)) };
    },
    code: [
        "class Solution {",
        "    unsigned long long check(unsigned long long n, int d)",
        "    {",
        "        unsigned long long low = 1;",
        "        unsigned long long high = pow(n, 1.0 / d) + 1;",
        "",
        "        // For a fixed exponent, increasing the base increases the sum.",
        "        while (low <= high)",
        "        {",
        "            unsigned long long mid = low + (high - low) / 2;",
        "            unsigned long long sum = 1, cur = 1;",
        "",
        "            // Include the constant term and the next d powers of mid.",
        "            for (int i = 0; i < d; ++i)",
        "                sum += cur *= mid;",
        "",
        "            if (sum > n)",
        "                high = mid - 1;",
        "            else if (sum < n)",
        "                low = mid + 1;",
        "            else",
        "                return mid;",
        "        }",
        "",
        "        return 0;",
        "    }",
        "",
        "public:",
        "    string smallestGoodBase(string n) {",
        "        unsigned long long tn = stoull(n);",
        "        unsigned long long x = 1;",
        "",
        "        for (int i = 62; i >= 1; --i)",
        "            if ((x << i) < tn)",
        "            {",
        "                auto cur = check(tn, i);",
        "",
        "                if (cur)",
        "                    return to_string(cur);",
        "            }",
        "",
        "        return to_string(tn - 1);",
        "    }",
        "};"
    ],
    trace({n}) {
        if(typeof n!=="string"||!/^\d{1,19}$/.test(n)||BigInt(n)<3n||BigInt(n)>10n**18n)
            throw Error("Enter n as decimal digits from 3 to 1000000000000000000.");
        const tn=BigInt(n),steps=[];
        for(let d=62;d>=1;--d) {
            if((1n<<BigInt(d))>=tn)continue;
            let low=1n,high=BigInt(Math.floor(Math.pow(Number(tn),1/d)+1));
            while(low<=high) {
                const mid=low+(high-low)/2n,powers=[1n];
                let sum=1n,cur=1n;
                for(let i=0;i<d;i++) {
                    cur=BigInt.asUintN(64,cur*mid);
                    powers.push(cur);
                    sum=BigInt.asUintN(64,sum+cur);
                }
                const phase=sum===tn?"COMPLETE":sum>tn?"LOWER":"RAISE";
                const note=sum===tn?"All powers sum to "+tn+". Return base "+mid+".":
                    sum+(sum>tn?" > "+tn+". Set high to "+(mid-1n):" < "+tn+". Set low to "+(mid+1n));
                const snap={low,high,mid,sum,d,phase,note,powers};
                if(steps.length===180)steps.splice(50,1);
                steps.push({title:phase+" at exponent "+d,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
                if(sum>tn)high=mid-1n;
                else if(sum<tn)low=mid+1n;
                else {steps.at(-1).result=String(mid);return steps;}
            }
        }
        steps.at(-1).result=String(tn-1n);
        return steps;
    }
};
