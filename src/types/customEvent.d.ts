declare namespace MediaHarvest {
  interface MediaResponseDetail {
    path: string
    status: number
    body: string
  }
}

interface CustomEventMap {
  'mh:media-response': CustomEvent<MediaHarvest.MediaResponseDetail>
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface DocumentEventMap extends CustomEventMap {}
