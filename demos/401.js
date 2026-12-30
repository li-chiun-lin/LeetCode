export default {
    id: 401,
    title: "401. Binary Watch \u2014 LED combinations",
    subtitle: "Enumerate LED combinations and decode valid clock readings in $O(1)$ time and space for ten fixed bits.",
    fields: [{ "key": "turnedOn", "label": "turnedOn", "type": "number", "placeholder": "1" }],
    presets: [{ "name": "Example 1", "input": { "turnedOn": 1 } },
        { "name": "Example 2", "input": { "turnedOn": 0 } },
        { "name": "Example 3", "input": { "turnedOn": 2 } },
        { "name": "Example 4", "input": { "turnedOn": 9 } }],
    randomInput() { return { turnedOn: 2 + Math.floor(Math.random() * 5) }; },
    code: [
        "class Solution {",
        "public:",
        "    void rec(int n, int i, int mask, vector<string> &result)",
        "    {",
        "        // Once all LEDs are set, split the mask at the six minute bits.",
        "        if (n == 0)",
        "        {",
        "            int m = mask & 0x3f;",
        "            int h = mask >> 6;",
        "",
        "            if (h > 11 || m > 59)",
        "                return ;",
        "",
        "            string t = to_string(h) + \":\" + ((m < 10) ? \"0\" : \"\") + to_string(m);",
        "            result.push_back(t);",
        "        }",
        "        else",
        "        {",
        "            -- n;",
        "",
        "            while (++ i < 10)",
        "                rec(n, i, mask | (1 << i), result);",
        "        }",
        "    }",
        "    vector<string> readBinaryWatch(int turnedOn) {",
        "        vector<string> result;",
        "",
        "        rec(turnedOn, -1, 0, result);",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({ turnedOn }) {
        if (!Number.isInteger(turnedOn) || turnedOn < 0 || turnedOn > 10)
            throw Error("turnedOn must be an integer from 0 to 10.");
        const steps = [], times = [];
        let examined = 0, last = 0;
        function dial(mask, title, note) {
            const lamps = (count, offset) => Array.from({ length: count }, (_, i) => {
                const weight = 1 << (count - i - 1);
                return { value: weight, state: mask & (weight << offset) ? "found" : "muted" };
            });
            steps.push({ title, note, vars: { turnedOn, examined, valid: times.length }, views: [
                { type: "array", label: "Hours · lit weights add to " + (mask >> 6), items: lamps(4, 6) },
                { type: "array", label: "Minutes · lit weights add to " + (mask & 63), items: lamps(6, 0) },
                { type: "grid", label: "Valid readings", rows: Array.from(
                    {length:Math.ceil(times.length/8)}, (_,row)=>times.slice(8*row,8*row+8)) }
            ] });
        }
        function rec(n, i, mask) {
            if (n) {
                while (++i < 10) rec(n - 1, i, mask | (1 << i));
                return;
            }
            last = mask;
            examined++;
            const h = mask >> 6, m = mask & 63;
            const valid = h < 12 && m < 60;
            const time = h + ":" + String(m).padStart(2, "0");
            if (valid) times.push(time);
            if (steps.length < 179) dial(mask, (valid ? "Keep " : "Reject ") + time,
                valid ? "Both fields fit the 12-hour clock." : "Hours must be below 12 and minutes below 60.");
        }
        rec(turnedOn, -1, 0);
        dial(last, "Valid times: " + times.length, "Masks checked: " + examined + ". LEDs lit: " + turnedOn + ".");
        steps.at(-1).result=times;
        steps.at(-1).computationComplete=true;
        if(examined>179) steps.at(-1).playbackTruncated=true;
        return steps;
    }
};
