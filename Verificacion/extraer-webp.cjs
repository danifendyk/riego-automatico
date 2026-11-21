const fs = require("node:fs");
const path = require("node:path");

const target = path.resolve(process.argv[3] ?? path.join(__dirname, "..", "Imagenes"));
const source = path.resolve(process.argv[2] ?? target);
const sources = [
  { script: "fotos-componentes.js", folder: "catalogo" },
  { script: "planos-captura.js", folder: "planos" }
];

function readImages({ script, folder }) {
  const contents = fs.readFileSync(path.join(source, script), "utf8");
  const entries = contents.matchAll(/["']([\w-]+)["']\s*:\s*["']data:image\/webp;base64,([A-Za-z0-9+/]+={0,2})["']/g);
  const images = new Map();
  for (const [, name, encoded] of entries) {
    const bytes = Buffer.from(encoded, "base64");
    if (images.has(name) || bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WEBP" || bytes.readUInt32LE(4) + 8 !== bytes.length) {
      throw new Error(`${script}: WebP inválido o duplicado (${name})`);
    }
    images.set(name, bytes);
  }
  if (!images.size) throw new Error(`${script}: indicá la carpeta con las versiones originales en base64`);
  return { folder, images };
}

try {
  const batches = sources.map(readImages);
  for (const { folder, images } of batches) {
    const directory = path.join(target, folder);
    fs.mkdirSync(directory, { recursive: true });
    for (const [name, bytes] of images) {
      const file = path.join(directory, name + ".webp");
      if (!fs.existsSync(file)) fs.writeFileSync(file, bytes, { flag: "wx" });
      else if (!fs.readFileSync(file).equals(bytes)) throw new Error(`El archivo existente difiere: ${file}`);
    }
    console.log(`${folder}: ${images.size} archivos WebP`);
  }
} catch (error) {
  console.error(error.message);
  console.error('Uso: node extraer-webp.cjs "carpeta de los JS originales" "carpeta Imagenes de destino"');
  process.exitCode = 1;
}
