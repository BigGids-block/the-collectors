import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath:"/usr/bin/google-chrome", args:["--no-sandbox"], headless:true });
const p = await b.newPage(); await p.setViewport({width:390,height:900});
const base="http://localhost:4311";
await p.goto(base+"/submit",{waitUntil:"networkidle0"});
// invalid first
await p.click("button[type=submit]"); await p.waitForSelector(".err",{timeout:5000}); console.log("errors shown:", (await p.$$(".err")).length);
const set = async (n,v)=>{ await p.$eval(`[name=${n}]`,(e,v)=>{e.value=v},v) };
await set("title","Test Story Alpha"); await set("company","TestCo"); await set("year","2019"); await p.select("[name=category]","classic");
await set("storyType","Test"); await set("industry","Testing"); await set("hook","A test hook that is long enough.");
await set("story","This is a test story. ".repeat(10)); await set("why","Because testing proves that it works well. ".repeat(2)); await set("lesson","Always test the full flow end to end.");
await set("sources","https://example.com/x"); await p.click("input[value=underdog]");
await p.click("button[type=submit]"); await p.waitForSelector(".notice.ok",{timeout:8000}); console.log("submitted OK");
await p.goto(base+"/browse?q=alpha",{waitUntil:"networkidle0"}); console.log("public sees before approve:", (await p.$$(".card")).length);
await p.goto(base+"/admin",{waitUntil:"networkidle0"}); console.log("queue:", (await p.$$(".panel")).length);
await p.click("button[value=approve]"); await new Promise(r=>setTimeout(r,1500));
await p.goto(base+"/browse?q=alpha",{waitUntil:"networkidle0"}); console.log("public sees after approve:", (await p.$$(".card")).length);
await p.goto(base+"/submit",{waitUntil:"networkidle0"});
await b.close();
