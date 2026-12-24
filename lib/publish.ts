import { wrap, type Version } from './art'

export async function publish(art: Version, format: string) {
  const source = wrap(art, art.hidden)
  if (format === 'SVG') {
    const { optimize } = await import('svgo/browser')
    const result = optimize(source, {
      plugins: [
        'cleanupNumericValues',
        'convertPathData',
        'convertColors',
        'removeEmptyAttrs',
        'removeEmptyContainers',
        'sortAttrs',
      ],
    })
    return new Blob([result.data], { type: 'image/svg+xml' })
  }
  const { jsPDF } = await import('jspdf')
  const { svg2pdf } = await import('svg2pdf.js')
  const { width, height } = art
  const el = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement
  const pdf = new jsPDF({
    orientation: width >= height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [width, height],
    compress: true,
  })
  await svg2pdf(el, pdf, { width, height })
  return pdf.output('blob')
}
