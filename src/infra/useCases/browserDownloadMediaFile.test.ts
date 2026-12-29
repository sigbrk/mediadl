import BrowserDownloadDispatched from '#domain/events/BrowserDownloadDispatched'
import BrowserDownloadIsFailed from '#domain/events/BrowserDownloadFailed'
import { DownloadTarget } from '#domain/valueObjects/downloadTarget'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { BrowserDownloadMediaFile } from './browserDownloadMediaFile'
import { faker } from '@faker-js/faker/locale/en'
import { downloads } from 'webextension-polyfill'

const generateDownloadTarget = () =>
  new DownloadTarget({
    filename: faker.system.fileName(),
    url: 'https://pbs.twimg.com/media/sample.jpg',
  })

afterEach(() => jest.resetAllMocks())

it('can download target file and emit browser download event', async () => {
  const mockDownload = jest.spyOn(downloads, 'download').mockResolvedValue(1)
  const tweetInfo = new TweetInfo({
    screenName: 'someone',
    tweetId: '1145141919810',
  })
  const useCase = new BrowserDownloadMediaFile(tweetInfo, false)

  const targets = faker.helpers.multiple(generateDownloadTarget, {
    count: faker.number.int({ min: 1, max: 20 }),
  })

  await Promise.all(targets.map(target => useCase.process({ target })))

  expect(mockDownload).toHaveBeenCalledTimes(targets.length)
  expect(useCase.events.length).toBe(targets.length)
  expect(
    useCase.events.every(event => event instanceof BrowserDownloadDispatched)
  ).toBeTruthy()
})

it('can emit internal error event when the browser download api has error', async () => {
  const mockDownload = jest
    .spyOn(downloads, 'download')
    .mockResolvedValue(undefined as unknown as number)
  const tweetInfo = new TweetInfo({
    screenName: 'someone',
    tweetId: '1145141919810',
  })
  const useCase = new BrowserDownloadMediaFile(tweetInfo, false)

  const targets = faker.helpers.multiple(generateDownloadTarget, {
    count: faker.number.int({ min: 1, max: 20 }),
  })

  await Promise.all(targets.map(target => useCase.process({ target })))

  expect(mockDownload).toHaveBeenCalledTimes(targets.length)
  expect(useCase.events.length).toBe(targets.length)
  expect(
    useCase.events.every(event => event instanceof BrowserDownloadIsFailed)
  ).toBeTruthy()
})

it.each([
  'http://pbs.twimg.com/media/foo.jpg',
  'https://pbs.twimg.com.evil.example/foo.png',
  'https://video.twimg.com@example.org/a.mp4',
  'https://user@video.twimg.com/a.mp4',
  'https://video.twimg.com:8080/file.mp4',
  'https://pbs.twimg.com/media/file.exe',
  'https://pbs.twimg.com/media/file.exe?format=jpg',
  'file:///tmp/foo.jpg',
  'data:text/html,hello',
  'javascript:alert(1)',
  'invalid',
])('blocks unsafe download %s', async url => {
  const download = jest.spyOn(downloads, 'download').mockResolvedValue(1)
  const useCase = new BrowserDownloadMediaFile(
    new TweetInfo({ screenName: 'alice', tweetId: '123' }),
    false
  )
  await useCase.process({
    target: new DownloadTarget({ url, filename: 'sample.jpg' }),
  })
  expect(download).not.toHaveBeenCalled()
  expect(useCase.isOk).toBe(false)
})

it.each([
  'https://pbs.twimg.com/media/sample?format=jpg&name=orig',
  'https://pbs.twimg.com/ext_tw_video_thumb/sample.jpg:orig',
  'https://video.twimg.com/vid/sample.mp4?tag=3',
])('allows X media %s', async url => {
  const download = jest.spyOn(downloads, 'download').mockResolvedValue(1)
  const useCase = new BrowserDownloadMediaFile(
    new TweetInfo({ screenName: 'alice', tweetId: '123' }),
    false
  )
  await useCase.process({
    target: new DownloadTarget({ url, filename: 'file' }),
  })
  expect(download).toHaveBeenCalledWith(
    expect.objectContaining({ url, conflictAction: 'uniquify' })
  )
})
