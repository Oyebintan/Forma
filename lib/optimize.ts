import svgpath from 'svgpath'

// Operate only on generated path data and solid colors. Keep IDs, titles and licenses.
export function optimizeSVG(svg: string) {
  return svg
    .replace(/ d="([^"]+)"/g, (attr, d) => {
      const path = svgpath(d)
      if (path.err) return attr
      const compact = path.toString()
      return compact.length < d.length ? ' d="' + compact + '"' : attr
    })
    .replace(/(fill|stroke|stop-color)="#([\da-f])\2([\da-f])\3([\da-f])\4"/gi, '$1="#$2$3$4"')
    .replaceAll('<defs></defs>', '')
    .replace(/<(path|circle|rect|line|ellipse|polygon|polyline|stop)( [^>]+)><\/\1>/g, '<$1$2/>')
}
