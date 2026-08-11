interface ReadyAwareApplication {
  whenReady(): Promise<void>
}

export const runWhenReady = async(
  app: ReadyAwareApplication,
  listener: () => void
): Promise<void> => {
  await app.whenReady()
  listener()
}
