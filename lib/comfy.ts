import { ratios, styles } from './art.ts'

export function workflow(
  prompt: string,
  ratio: string,
  style: number,
  palette: string[],
  seed: number,
  checkpoint: string,
  custom?: unknown,
) {
  const [width, height] = ratios[ratio]
  const description =
    prompt +
    ', ' +
    styles[style] +
    ' editorial illustration, professional art direction, harmonious limited palette ' +
    palette.join(', ') +
    ', intentional negative space, clean silhouettes, expressive shapes, no lettering'
  const negative =
    'watermark, signature, extra fingers, duplicate limbs, jpeg artifacts, blurry, distorted text'
  const tokens: Record<string, string | number> = {
    '{{prompt}}': description,
    '{{negative}}': negative,
    '{{seed}}': seed,
    '{{width}}': width,
    '{{height}}': height,
  }
  if (custom) {
    if (!JSON.stringify(custom).includes('"{{prompt}}"'))
      throw Error('Add a {{prompt}} string input to your API workflow.')
    return JSON.parse(
      JSON.stringify(custom, (_, v) =>
        typeof v === 'string' && Object.hasOwn(tokens, v) ? tokens[v] : v,
      ),
    )
  }
  return {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: checkpoint } },
    2: { class_type: 'CLIPTextEncode', inputs: { text: description, clip: ['1', 1] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
    4: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
    5: {
      class_type: 'KSampler',
      inputs: {
        model: ['1', 0],
        positive: ['2', 0],
        negative: ['3', 0],
        latent_image: ['4', 0],
        seed,
        steps: 30,
        cfg: 6,
        sampler_name: 'dpmpp_2m',
        scheduler: 'karras',
        denoise: 1,
      },
    },
    6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
    7: { class_type: 'SaveImage', inputs: { images: ['6', 0], filename_prefix: 'Forma' } },
  }
}
