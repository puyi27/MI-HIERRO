import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const RECRAFT_BASE_URL = process.env.RECRAFT_API_BASE_URL?.trim().replace(/\/$/, "") || "https://external.api.recraft.ai/v1";
const OUTPUT_DIR = path.resolve(process.cwd(), "public", "mockups");

const MOCKUP_PROMPTS = [
  {
    id: "burladero",
    prompt:
      "Front-facing authentic photograph of a blank traditional Spanish bullring wooden burladero painted in deep almagre burgundy red with a clean white ornamental rectangular pin-stripe border painted around a completely empty center wooden panel, sunlit arena albero sand at base, no letters, no logos, natural daylight, square 1:1.",
  },
  {
    id: "almohadilla",
    prompt:
      "Overhead studio photograph of a blank traditional Spanish bullring folding stadium cushion in deep forest green canvas with a centered vertical red-yellow-red Spanish flag ribbon and small plain brown leather clasp, completely empty lower-right corner for embroidery, clean neutral light backdrop, no letters, no logos, square 1:1.",
  },
  {
    id: "cuero",
    prompt:
      "Overhead studio close-up photograph of a single blank teardrop vegetable-tanned hazelnut Spanish vaquetilla leather keychain fob hanging from a brushed steel split keyring resting flat on warm rustic oak wood, completely empty wide lower leather body, fine edge stitching, no stamps, no text, warm side light, square 1:1.",
  },
  {
    id: "cancela",
    prompt:
      "Straight-on daytime architectural photograph of a blank symmetrical black wrought-iron Spanish country estate gate between two whitewashed lime-plaster pillars with open holm-oak dehesa pasture visible behind the bars and a completely empty open upper arch crest at center top, no logos, no text, square 1:1.",
  },
  {
    id: "polo",
    prompt:
      "Overhead studio flat-lay photograph of a blank neatly folded luxury white honeycomb cotton piqué polo shirt with an upright vertical two-button mother-of-pearl placket centered at the top over dark walnut wood, completely empty clean chest area, no embroidery, no labels, square 1:1.",
  },
  {
    id: "capote",
    prompt:
      "Overhead studio close-up photograph of the blank bright magenta capote rose pink heavy silk twill exterior cape body folded gracefully over warm rustic wood with a crisp vertical seam and natural cloth folds, completely empty center field, no yellow lining, no embroidery, no text, square 1:1.",
  },
  {
    id: "forja",
    prompt:
      "Overhead studio macro photograph of a dark hammered blackened forged steel anvil plate surface with subtle anvil scale patina and brushed metallic grain, completely empty dark metal center, moody warm forge rim lighting, no letters, no stamps, square 1:1.",
  },
  {
    id: "sello",
    prompt:
      "Overhead macro studio photograph of a blank brushed sterling silver oval signet ring bezel resting face-up centered on matte black velvet and dark slate stone, completely smooth empty flat oval metal table, soft diffused jewelry studio light, no engraving, no initials, square 1:1.",
  },
];

async function generateWithRecraft(prompt, apiKey) {
  const response = await fetch(`${RECRAFT_BASE_URL}/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "recraftv4",
      prompt,
      size: "1024x1024",
      n: 1,
      response_format: "b64_json",
      image_format: "png",
    }),
  });
  if (!response.ok) {
    throw new Error(`Recraft ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  const payload = await response.json();
  const entry = payload?.data?.[0] ?? payload?.image;
  if (entry?.b64_json) {
    return Buffer.from(entry.b64_json, "base64");
  }
  if (entry?.url) {
    const imgRes = await fetch(entry.url);
    if (!imgRes.ok) throw new Error(`Download failed ${imgRes.status}`);
    return Buffer.from(await imgRes.arrayBuffer());
  }
  throw new Error("Empty image response");
}

async function main() {
  const apiKey = process.env.RECRAFT_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RECRAFT_API_KEY requerida en el entorno");
  }
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const filterArg = process.argv[2]?.trim().toLowerCase();
  const targets = filterArg ? MOCKUP_PROMPTS.filter((item) => item.id === filterArg) : MOCKUP_PROMPTS;

  for (const target of targets) {
    const pngBuffer = await generateWithRecraft(target.prompt, apiKey);
    const outPath = path.join(OUTPUT_DIR, `${target.id}.webp`);
    await sharp(pngBuffer).resize(1024, 1024, { fit: "cover" }).webp({ quality: 90 }).toFile(outPath);
    console.info(`Generated ${outPath}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
