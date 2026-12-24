import '@fontsource-variable/inter/index.css'
import './styles.css'
export const metadata = {
  title: 'Forma — Illustration Studio',
  description: 'Generate, vectorize and recolor illustrations. Export layered SVGs, PNGs and JPGs.',
  icons: { icon: '/forma.svg' },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
