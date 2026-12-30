export default {
    id: 405,
    title: "405. Convert a Number to Hexadecimal \u2014 Nibble extraction",
    subtitle: "Extract hexadecimal digits four bits at a time in $O(1)$ time and space for a 32-bit integer.",
    fields: [{ "key": "num", "label": "num", "type": "number", "placeholder": "26" }],
    presets: [{ "name": "Example 1", "input": { "num": 26 } },
        { "name": "Example 2", "input": { "num": -1 } },
        { "name": "Example 3", "input": { "num": 0 } }],
    randomInput() { return { num: (Math.random() < .5 ? -1 : 1) * (256 + Math.floor(Math.random() * 65000)) }; },
    code: [
        "class Solution {",
        "public:",
        "    string toHex(int num) {",
        "        // Zero would skip the extraction loop and leave the string empty.",
        "        if (num == 0)",
        "            return \"0\";",
        "",
        "        unsigned int n = num;",
        "        char digits[] = \"0123456789abcdef\";",
        "        string result = \"\";",
        "",
        "        while (n)",
        "        {",
        "            result += digits[n & 0x0f];",
        "            n >>= 4;",
        "        }",
        "",
        "        reverse(result.begin(), result.end());",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({ num }) {
        if (!Number.isInteger(num) || num < -2147483648 || num > 2147483647)
            throw Error("num must be a signed 32-bit integer from -2147483648 through 2147483647.");
        let n=num>>>0, result="";
        const steps=[], digits="0123456789abcdef";
        const groups=n.toString(2).padStart(32,"0").match(/.{4}/g);
        function record(title,note,index) {
            steps.push({title,note,vars:{num,n,result},views:[
                {type:"array",label:"Unsigned 32-bit pattern",items:groups.map((value,i)=>({
                    value,state:i===index?"active":i>index?"found":"muted"}))},
                {type:"array",label:index<0?"Hexadecimal":"Least significant digit first",items:[...result]}
            ]});
        }
        if (!n) result="0";
        while (n) {
            const digit=n&15;
            result+=digits[digit];
            record("Extract "+digits[digit],"Low four bits give "+digit+". Shift right by four bits next.",8-result.length);
            n>>>=4;
        }
        result=[...result].reverse().join("");
        record("Return "+result,num===0?"Zero has one digit.":"Reverse the extracted digits to restore place order.",-1);
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
