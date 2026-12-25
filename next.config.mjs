import path from 'node:path'

export default {
  webpack(config) {
    config.module.rules.push({
      test: /vtracer_wasm\.js$/,
      loader: path.resolve('scripts/vtracer-loader.cjs'),
    })
    return config
  },
  devIndicators: false,
  ...(process.env.CODEX_PREVIEW_HOST && { allowedDevOrigins: [process.env.CODEX_PREVIEW_HOST] }),
}
