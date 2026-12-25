import { useEffect, useState } from 'react'

export function SaveFile({ file }: { file: File }) {
  const [url, setURL] = useState('')
  useEffect(() => {
    const href = URL.createObjectURL(file)
    setURL(href)
    return () => URL.revokeObjectURL(href)
  }, [file])
  if (!url) return null
  return (
    <section
      className="ready-file"
      ref={(el) => {
        el?.scrollIntoView({ block: 'nearest' })
      }}
    >
      <strong>{file.name}</strong>
      <p>
        Download blocked? Open the file in a new tab and press Ctrl or Cmd + S. If the preview
        blocks tabs, copy this local address into a new tab in the same browser. Keep this window
        open.
      </p>
      <a href={url} target="_blank" rel="noopener noreferrer">
        Open file in new tab ↗
      </a>
      <input
        aria-label="Local file address"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        onClick={(e) => e.currentTarget.select()}
      />
      {file.type.startsWith('image/') && (
        <>
          <img src={url} alt="Full resolution export" />
          <p>You can also right-click the image to save it.</p>
        </>
      )}
    </section>
  )
}
