import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({a,b,carry,digits,phase,note}) {
    const svg=createAtelierCanvas(920,417,note);
    const done=phase==="COMPLETE", n=Math.max(a.length,b.length)+1;
    drawAtelierHeader(svg,{title:"415. Add Strings",badgeText:phase,badgeTone:done?"emerald":"brass"});
    drawCard(svg,30,73,860,250);
    const gap=Math.min(63,690/n),x=i=>837-gap*i;
    const column=digits.length-1;
    if(!done) drawCard(svg,x(column)-gap/2,88,gap,219,P.brass,1,P.brassBg,8);
    function row(label,chars,y,tone) {
        drawPill(svg,106,y,100,27,label,TONES.neutral);
        [...chars].forEach((char,i)=>drawPill(svg,x(i),y,gap-5,34,char,
            {...(i===column&&!done?TONES.brass:tone),fontSize:18}));
    }
    row("num1",a,160,TONES.indigo);
    row("+ num2",b,210,TONES.indigo);
    svg.appendChild(svgEl("path",{d:"M175 242 H865",stroke:P.teal,"stroke-width":2}));
    row("sum",digits,278,TONES.emerald);
    if(carry) {
        drawPill(svg,x(column+1),109,35,26,"1",TONES.brass);
        drawArrowSegment(svg,[x(column),131],[x(column+1)+18,112],P.brass);
    }
    drawPill(svg,460,370,850,43,note,{...TONES[done?"emerald":"neutral"],fontSize:15});
    return svg;
}

function addition({num1,num2},mode) {
    for(const [field,value] of Object.entries({num1,num2}))
        if(typeof value!=="string"||!/^(0|[1-9][0-9]{0,14})$/.test(value))
            throw Error(field+" needs 1 to 15 decimal digits without leading zeros, except 0.");
    if(mode==="pad"&&num1.length<num2.length) [num1,num2]=[num2,num1];
    const a=[...num1].reverse(),b=[...num2].reverse(),steps=[];
    let carry=0,digits="";
    function frame(phase,note) {
        const snap={phase,note,a,b,carry,digits};
        steps.push({title:phase,note,views:[{type:"custom",frameless:true,
            render(host){host.appendChild(renderSvg(snap));}}]});
    }
    function column(left,right,phase) {
        const total=left+right+carry;
        const equation=left+" + "+right+" + "+carry+" = "+total;
        digits+=total%10;
        carry=Math.floor(total/10);
        frame(phase,equation+". Write "+total%10+" and carry "+carry+".");
    }
    if(mode==="pad") {
        while(b.length<a.length)b.push("0");
        for(let i=0;i<a.length;i++)column(+a[i],+b[i],"PADDED ADD");
        if(carry)column(0,0,"FINAL CARRY");
    } else if(mode==="tails") {
        while(num1.length&&num2.length) {
            column(+num1.at(-1),+num2.at(-1),"PAIR");
            num1=num1.slice(0,-1);
            num2=num2.slice(0,-1);
        }
        while(num1.length){column(+num1.at(-1),0,"TAIL 1");num1=num1.slice(0,-1);}
        while(num2.length){column(0,+num2.at(-1),"TAIL 2");num2=num2.slice(0,-1);}
        while(carry)column(0,0,"FINAL CARRY");
    } else {
        while(num1.length||num2.length||carry) {
            column(Number(num1.at(-1)||0),Number(num2.at(-1)||0),"ADD");
            num1=num1.slice(0,-1);
            num2=num2.slice(0,-1);
        }
    }
    const result=[...digits].reverse().join("");
    frame("COMPLETE","Return "+result);
    steps.at(-1).result=result;
    steps.at(-1).computationComplete=true;
    return steps;
}

export default {
    stageOnly: true,
    id: 415,
    title: "415. Add Strings \u2014 Zero padding",
    subtitle: "Compare three right-to-left addition loops with $O(n+m)$ time and space.",
    fields: [{ "key": "num1", "label": "num1", "type": "text", "placeholder": "11" },
        { "key": "num2", "label": "num2", "type": "text", "placeholder": "123" }],
    presets: [{ "name": "Example 1", "input": { "num1": "11", "num2": "123" } },
        { "name": "Example 2", "input": { "num1": "999", "num2": "1" } },
        { "name": "Example 3", "input": { "num1": "0", "num2": "0" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { num1: String(1000+r(9000))+"9", num2: String(11+r(88)) };
    },
    approaches: [{ name: "Zero padding",
            subtitle: "Pad the reversed shorter operand and add in place in $O(n+m)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    string addStrings(string num1, string num2) {",
                "        // Use the longer operand as the output buffer.",
                "        if (num1.size() < num2.size())",
                "            return addStrings(num2, num1);",
                "",
                "        reverse(num1.begin(), num1.end());",
                "        reverse(num2.begin(), num2.end());",
                "",
                "        num2.resize(num1.size(), '0');",
                "",
                "        int carry = 0;",
                "        int total = 0;",
                "",
                "        for (int i = 0; i < num1.size(); ++i)",
                "        {",
                "            total = num1[i] - '0' + num2[i] - '0' + carry;",
                "            num1[i] = (total % 10) + '0';",
                "            carry = total / 10;",
                "        }",
                "",
                "        if (carry)",
                "            num1.push_back('1');",
                "",
                "        reverse(num1.begin(), num1.end());",
                "",
                "        return num1;",
                "    }",
                "};"
            ],
            trace(input) { return addition(input,"pad"); } }, { name: "Separate tails",
            subtitle: "Add shared columns and then drain each tail in $O(n+m)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    string addStrings(string num1, string num2) {",
                "        string result = \"\";",
                "        int carry = 0;",
                "",
                "        // Process shared columns before draining the longer operand.",
                "        while (num1.size() && num2.size())",
                "        {",
                "            carry += num1.back() - '0' + num2.back() - '0';",
                "            result.push_back(carry % 10 + '0');",
                "            carry /= 10;",
                "",
                "            num1.pop_back();",
                "            num2.pop_back();",
                "        }",
                "",
                "        while (num1.size())",
                "        {",
                "            carry += num1.back() - '0';",
                "            result.push_back(carry % 10 + '0');",
                "            carry /= 10;",
                "",
                "            num1.pop_back();",
                "        }",
                "",
                "        while (num2.size())",
                "        {",
                "            carry += num2.back() - '0';",
                "            result.push_back(carry % 10 + '0');",
                "            carry /= 10;",
                "",
                "            num2.pop_back();",
                "        }",
                "",
                "        while (carry)",
                "        {",
                "            result.push_back(carry % 10 + '0');",
                "            carry /= 10;",
                "        }",
                "",
                "        reverse(begin(result), end(result));",
                "",
                "        return result.empty() ? \"0\" : result;",
                "    }",
                "};"
            ],
            trace(input) { return addition(input,"tails"); } }, { name: "Unified loop",
            subtitle: "Consume digits or a remaining carry in one loop in $O(n+m)$ time and space.",
            code: [
                "class Solution {",
                "public:",
                "    string addStrings(string num1, string num2) {",
                "        string result = \"\";",
                "        int carry = 0;",
                "",
                "        // A leftover carry needs one more iteration even after both strings empty.",
                "        while (num1.size() || num2.size() || carry)",
                "        {",
                "            if (num1.size())",
                "            {",
                "                carry += num1.back() - '0';",
                "                num1.pop_back();",
                "            }",
                "",
                "            if (num2.size())",
                "            {",
                "                carry += num2.back() - '0';",
                "                num2.pop_back();",
                "            }",
                "",
                "            result.push_back(carry % 10 + '0');",
                "            carry /= 10;",
                "        }",
                "",
                "        reverse(begin(result), end(result));",
                "",
                "        return result.empty() ? \"0\" : result;",
                "    }",
                "};"
            ],
            trace(input) { return addition(input,"unified"); } }]
};
