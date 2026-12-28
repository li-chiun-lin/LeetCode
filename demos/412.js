export default {
    id: 412,
    title: "412. Fizz Buzz \u2014 Divisibility tests",
    subtitle: "Test divisibility by 3 and 5 independently in $O(n)$ iterations and $O(n \\log(n+1))$ output characters.",
    fields: [{ "key": "n", "label": "n", "type": "number", "placeholder": "15" }],
    presets: [{ "name": "Example 1", "input": { "n": 15 } },
        { "name": "Example 2", "input": { "n": 3 } },
        { "name": "Example 3", "input": { "n": 5 } }],
    randomInput() { return { n: 15 + Math.floor(Math.random() * 16) }; },
    code: [
        "class Solution {",
        "public:",
        "    vector<string> fizzBuzz(int n) {",
        "        vector<string> result;",
        "",
        "        // Build each entry in place so multiples of 15 receive both words.",
        "        for (int i = 1; i <= n; ++i)",
        "        {",
        "            result.push_back(\"\");",
        "",
        "            if (i % 3 == 0)",
        "                result.back() += \"Fizz\";",
        "",
        "            if (i % 5 == 0)",
        "                result.back() += \"Buzz\";",
        "",
        "            if (result.back().empty())",
        "                result.back() += to_string(i);",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({n}) {
        if(!Number.isInteger(n)||n<1||n>10000) throw Error("n must be an integer from 1 to 10000.");
        const result=[],steps=[];
        for(let i=1;i<=n;i++) {
            let entry="";
            if(i%3===0) entry+="Fizz";
            if(i%5===0) entry+="Buzz";
            if(!entry) entry=String(i);
            result.push(entry);
            if(i>178 && i<n)continue;
            const start=Math.max(0,i-15);
            steps.push({
                title:i===n?"Completed "+n+" entries":"Append "+entry,
                note:i+" gives remainders "+i%3+" and "+i%5+". "+(entry===String(i)?"Neither test passes. Keep the number.":"Append "+entry+"."),
                vars:{i,n,entry},
                views:[
                    {type:"grid",colHeaders:["Divisor","Remainder","Append"],rows:[[3,i%3,i%3?"-":"Fizz"],[5,i%5,i%5?"-":"Buzz"]]},
                    {type:"array",label:"Entries "+(start+1)+" through "+i,items:result.slice(start).map((value,j)=>({
                        value,state:start+j===i-1?"active":value==="FizzBuzz"?"found":"default"}))}
                ],
                ...(i===n?{result}: {})
            });
        }
        return steps;
    }
};
