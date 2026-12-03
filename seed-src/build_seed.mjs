import a from './seed1.mjs'; import b from './seed2.mjs'; import c from './seed3.mjs';
import fs from 'fs';
const all=[...a,...b,...c].map(s=>({...s,status:"published",submittedAt:null}));
fs.mkdirSync('../data',{recursive:true});
fs.writeFileSync('../data/stories.json',JSON.stringify(all,null,2));
console.log(all.length, [...new Set(all.map(s=>s.category))].map(c=>c+':'+all.filter(s=>s.category==c).length).join(' '));
