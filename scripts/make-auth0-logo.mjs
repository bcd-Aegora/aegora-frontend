import sharp from "sharp";
import fs from "node:fs";

const { data, info } = await sharp("public/aeri/aegora-brand-mark.png")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

for (let i = 0; i < data.length; i += 4) {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  if (r < 28 && g < 28 && b < 28) data[i + 3] = 0;
}

const out = await sharp(data, {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .resize(256, 256, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png({ compressionLevel: 9 })
  .toBuffer();

fs.writeFileSync("public/aeri/aegora-auth0-logo.png", out);

const b64 = out.toString("base64");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/png;base64,${b64}"/></svg>\n`;
fs.writeFileSync("public/aeri/aegora-auth0-logo.svg", svg);

console.log(JSON.stringify({ pngBytes: out.length, svgBytes: svg.length }));
