import { minifySync, transformSync } from "rolldown/experimental"; import fs from "fs"; import zlib from "zlib"; import path from "path";
let tot=0;
for(const f of process.argv.slice(2)){const t=transformSync(f,fs.readFileSync(f,"utf8"),{jsx:{runtime:"automatic"}});const m=minifySync(f.replace(/x?$/,"").replace(/\.tsx?$/,".js"),t.code);const g=zlib.gzipSync(m.code,{level:9}).length;tot+=g;console.log(String(g).padStart(6),String(m.code.length).padStart(7),path.basename(f));}
console.log(tot,"total");
