// TEMPORARY exporter endpoint. Delete after exporting.
import { writeFile } from "node:fs/promises";
import path from "node:path";
export async function POST(req: Request) {
  const { name, data } = (await req.json()) as { name: string; data: string };
  if (!/^[\w./-]+\.png$/.test(name)) return new Response("bad", { status: 400 });
  await writeFile(path.join(process.cwd(), "public", name), Buffer.from(data.split(",")[1], "base64"));
  return new Response("ok");
}
