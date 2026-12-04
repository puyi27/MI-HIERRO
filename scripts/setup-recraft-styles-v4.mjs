import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const RECRAFT_BASE_URL = process.env.RECRAFT_API_BASE_URL || 'https://external.api.recraft.ai/v1'
const RECRAFT_API_KEY = process.env.RECRAFT_API_KEY
const RECRAFT_V3_BASE_STYLE = process.env.RECRAFT_V3_BASE_STYLE || 'digital_illustration'
const DRY_RUN = process.argv.includes('--dry-run')
const MAX_REFS = 5

const SCHOOLS = [
    { key: 'tradicional', envSuffix: 'TRADICIONAL' },
    { key: 'monograma', envSuffix: 'MONOGRAMA' },
    { key: 'heraldico', envSuffix: 'HERALDICO' },
    { key: 'geometrico', envSuffix: 'GEOMETRICO' }
]

const SCHOOL_EXCLUSION_PATTERNS = {
    heraldico: /escudo[-_]?(?:macizo|cerrado|grueso|deportivo)|heavy[-_]?shield|solid[-_]?shield|sports[-_]?badge/i,
    monograma: /apilad|stacked|espej|mirrored|back[-_]?to[-_]?back/i
}

const INPUT_CANDIDATES = ['scripts/recraft-refs-clean', 'scripts/recraft-refs', 'assets/style-refs']
const OUTPUT_ROOT = path.resolve(process.cwd(), 'assets/style-refs-normalized')

async function normalizeGlyph(inputPath, outputPath) {
    const binaryTrimmed = await sharp(inputPath)
        .flatten({ background: '#ffffff' })
        .grayscale()
        .threshold(180)
        .trim({ background: '#ffffff', threshold: 20 })
        .resize(630, 630, {
            fit: 'inside',
            withoutEnlargement: false,
            background: { r: 255, g: 255, b: 255, alpha: 1 }
        })
        .toBuffer()

    const normalizedBuffer = await sharp({
        create: {
            width: 1024,
            height: 1024,
            channels: 3,
            background: { r: 255, g: 255, b: 255 }
        }
    })
        .composite([{ input: binaryTrimmed, gravity: 'center' }])
        .blur(0.5)
        .png({ compressionLevel: 9 })
        .toBuffer()

    await fs.mkdir(path.dirname(outputPath), { recursive: true })
    await fs.writeFile(outputPath, normalizedBuffer)
    return normalizedBuffer
}

async function listSourceImages(dirPath, schoolKey) {
    const exclusion = SCHOOL_EXCLUSION_PATTERNS[schoolKey]
    try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true })
        return entries
            .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
            .filter((entry) => !exclusion || !exclusion.test(entry.name))
            .map((entry) => path.join(dirPath, entry.name))
            .sort()
    } catch {
        return []
    }
}

async function pixelArea(filePath) {
    try {
        const metadata = await sharp(filePath).metadata()
        return (metadata.width ?? 0) * (metadata.height ?? 0)
    } catch {
        return 0
    }
}

async function resolveSourceImages(schoolKey) {
    for (const candidate of INPUT_CANDIDATES) {
        const dirPath = path.resolve(process.cwd(), candidate, schoolKey)
        const files = await listSourceImages(dirPath, schoolKey)
        if (files.length === 0) continue
        const scored = await Promise.all(
            files.map(async (filePath) => ({ filePath, area: await pixelArea(filePath) }))
        )
        scored.sort((left, right) => right.area - left.area || left.filePath.localeCompare(right.filePath))
        return { dirPath, files: scored.slice(0, MAX_REFS).map((entry) => entry.filePath) }
    }
    return { dirPath: null, files: [] }
}

async function createRecraftStyle({ model, buffers, includeV3Style }) {
    const form = new FormData()
    form.append('model', model)
    if (includeV3Style) {
        form.append('style', RECRAFT_V3_BASE_STYLE)
    }

    buffers.forEach((buffer, index) => {
        const blob = new Blob([buffer], { type: 'image/png' })
        form.append(`file${index + 1}`, blob, `sample-${index + 1}.png`)
    })

    const response = await fetch(`${RECRAFT_BASE_URL}/styles`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${RECRAFT_API_KEY}`
        },
        body: form
    })

    if (!response.ok) {
        const errorBody = await response.text()
        throw new Error(`Recraft ${model} failed (${response.status}): ${errorBody}`)
    }

    const payload = await response.json()
    return payload.id
}

async function main() {
    if (!DRY_RUN && !RECRAFT_API_KEY) {
        console.error('Missing RECRAFT_API_KEY. Use --dry-run to only normalize images.')
        process.exit(1)
    }

    const envLines = []

    for (const school of SCHOOLS) {
        const { dirPath, files } = await resolveSourceImages(school.key)

        if (files.length === 0) {
            console.warn(`Skipping ${school.key}: no images found in ${INPUT_CANDIDATES.join(', ')}`)
            continue
        }

        const normalizedBuffers = []
        for (let i = 0; i < files.length; i += 1) {
            const targetFile = path.join(OUTPUT_ROOT, school.key, `${school.key}-${i + 1}.png`)
            const buffer = await normalizeGlyph(files[i], targetFile)
            normalizedBuffers.push(buffer)
        }

        console.log(`Normalized ${normalizedBuffers.length} samples for ${school.key} from ${dirPath}`)

        if (DRY_RUN) {
            continue
        }

        const v4StyleId = await createRecraftStyle({
            model: 'recraftv4_styles',
            buffers: normalizedBuffers,
            includeV3Style: false
        })

        const v3StyleId = await createRecraftStyle({
            model: 'recraftv3',
            buffers: normalizedBuffers,
            includeV3Style: true
        })

        envLines.push(`RECRAFT_STYLE_V4_${school.envSuffix}=${v4StyleId}`)
        envLines.push(`RECRAFT_STYLE_V3_${school.envSuffix}=${v3StyleId}`)
    }

    if (!DRY_RUN && envLines.length > 0) {
        console.log('\nAdd these IDs to .env.local:\n')
        console.log(envLines.join('\n'))
    }
}

main().catch((error) => {
    console.error(error.message)
    process.exit(1)
})