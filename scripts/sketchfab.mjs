import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdir, writeFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
const [mode = "search", value = "historical village"] = process.argv.slice(2);
if (!["search","details","download","tools"].includes(mode)) throw new Error("Invalid mode");
if (mode !== "tools" && !value.trim()) throw new Error("Missing query or model ID");
if (["details","download"].includes(mode) && !/^[a-f0-9]{32}$/i.test(value)) throw new Error("Expected a 32-character model UID");
const key = process.env.SKETCHFAB_API_KEY;
if (!key) throw new Error("Configure SKETCHFAB_API_KEY before running");
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [resolve("node_modules/sketchfab-mcp-server/build/index.js")],
  env: { ...Object.fromEntries(["PATH","HOME","USERPROFILE","SystemRoot","TEMP","TMP"].filter(k => process.env[k]).map(k => [k,process.env[k]])), SKETCHFAB_API_KEY: key },
  stderr: "ignore"
});
const client = new Client({ name: "stickman-assets", version: "1.0.0" }, { capabilities: {} });
const call = async (name, args) => {
  const result = await client.callTool({name, arguments: args});
  const output = result.content?.filter(c=>c.type==="text").map(c=>c.text).join("\n").trim() ?? "";
  const expected = {"sketchfab-search":/^Found \d+ models:/, "sketchfab-model-details":/^\[Model\]/, "sketchfab-download":/^Downloaded model /}[name];
  if (result.isError || !expected?.test(output)) {
    const reason = /invalid sketchfab api key|401|403|permission|not downloadable|no models found|no download formats/i.exec(output)?.[0] ?? "unexpected response";
    console.error(name+" failed: "+reason);
    throw new Error(name+" failed");
  }
  return result;
};
try {
  await client.connect(transport);
  const tools = await client.listTools();
  for (const name of ["sketchfab-search","sketchfab-model-details","sketchfab-download"]) {
    if (!tools.tools.some(t=>t.name===name)) throw new Error("Missing MCP tool: "+name);
  }
  await mkdir("results", {recursive:true});
  if (mode === "tools") {
    console.log(tools.tools.map(t=>t.name).join("\n"));
  } else if (mode === "search") {
    const result = await call("sketchfab-search", {query:value, downloadable:true, limit:10});
    await writeFile("results/search.json", JSON.stringify(result,null,2));
    console.log("Search completed; see results/search.json.");
  } else {
    // Independently verify the current public model metadata, because MCP output may omit licensing.
    const response = await fetch("https://api.sketchfab.com/v3/models/"+value, {headers:{Authorization:"Token "+key}});
    if (!response.ok) throw new Error("Model metadata request failed: "+response.status);
    const model = await response.json();
    const license = model.license?.url ?? "";
    const safeLicense = /^https?:\/\/(?:www\.)?creativecommons\.org\/(?:publicdomain\/zero\/1\.0|licenses\/by\/[1-4]\.0)\/?$/i.test(license);
    const metadata = {uid:value, name:model.name, author:model.user?.username, url:"https://sketchfab.com/3d-models/"+value, license, downloadable:model.isDownloadable};
    await writeFile("results/model.json",JSON.stringify(metadata,null,2));
    if (mode === "details") {
      await call("sketchfab-model-details",{modelId:value});
      console.log("Details verified; see results/model.json.");
    } else {
      if (!model.isDownloadable || !safeLicense) throw new Error("Download blocked: require downloadable CC0 or CC BY model with verified license URL");
      const target = resolve("assets",value);
      await mkdir(target,{recursive:true});
      await call("sketchfab-download",{modelId:value,format:"glb",outputPath:resolve(target,"model.glb")});
      const {readFile} = await import("node:fs/promises");
      const glb = await readFile(resolve(target,"model.glb"));
      if(glb.length < 20 || glb.toString("ascii",0,4)!=="glTF" || glb.readUInt32LE(4)!==2 || glb.readUInt32LE(8)!==glb.length) throw new Error("Downloaded file is not a valid GLB 2.0 container");
      await writeFile(resolve(target,"ATTRIBUTION.json"),JSON.stringify(metadata,null,2));
      console.log("Asset downloaded locally with attribution.");
    }
  }
} catch (e) {
  // Avoid logging upstream errors, which may include credentials or signed URLs.
  console.error("Sketchfab operation failed. Verify credentials, model license and MCP compatibility.");
  process.exitCode=1;
} finally {
  await client.close().catch(()=>{});
}
