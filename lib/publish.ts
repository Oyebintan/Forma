import { optimizeSVG } from './optimize'
import { wrap, type Version } from './art'

export async function publish(art: Version, format: string) {
  const source = wrap(art, art.hidden)
  if (format === 'SVG') {
    return new Blob([optimizeSVG(source)], { type: 'image/svg+xml' })
  }
  if (Math.max(art.width, art.height) > 14400)
    throw Error('PDF page exceeds 14,400 points. Export SVG or resize the canvas.')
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
