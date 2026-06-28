declare module 'mp4box' {
  interface MP4VideoTrack {
    nb_samples?: number
    timescale?: number
    duration?: number
  }

  interface MP4Info {
    videoTracks?: MP4VideoTrack[]
  }

  interface MP4File {
    onReady: ((info: MP4Info) => void) | null
    onError: ((error: unknown) => void) | null
    appendBuffer(buffer: ArrayBuffer): number
    flush(): void
  }

  interface MP4BoxStatic {
    createFile(): MP4File
  }

  const MP4Box: MP4BoxStatic
  export default MP4Box
}
