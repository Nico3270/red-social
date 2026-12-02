import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {root} from "./environment.mjs";
import path from "node:path";
const reference=JSON.parse(await readFile(path.join(root,"scripts/product-detail/reference.json"),"utf8"));
const destination=path.join(root,"public/product-detail-review");
await mkdir(destination,{recursive:true});
const manifest=[];
for(const [index,source] of reference.imagenes.entries()) {
  if(new URL(source).hostname!=="res.cloudinary.com") throw new Error("Only the recorded public image host is allowed");
  const response=await fetch(source,{signal:AbortSignal.timeout(30000)});
  if(!response.ok||!response.headers.get("content-type")?.startsWith("image/")) throw new Error("Public reference image unavailable");
  const bytes=Buffer.from(await response.arrayBuffer());
  const name=`${index+1}.png`;
  await writeFile(path.join(destination,name),bytes);
  manifest.push({source,name,sha256:createHash("sha256").update(bytes).digest("hex")});
}
await writeFile(path.join(destination,"manifest.json"),JSON.stringify(manifest,null,2));
console.log("Cached public reference images for isolated review; no product media updated.");
