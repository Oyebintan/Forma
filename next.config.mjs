export default {
  devIndicators: false,
  ...(process.env.CODEX_PREVIEW_HOST && { allowedDevOrigins: [process.env.CODEX_PREVIEW_HOST] }),
}
