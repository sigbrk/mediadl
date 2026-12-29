import TweetApiFailed from '#domain/events/TweetApiFailed'
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import { TweetUser } from '#domain/valueObjects/tweetUser'
import { MockTweetResponseCache } from '#mocks/caches/tweetResponseCache'
import { MockEventPublisher } from '#mocks/eventPublisher'
import { MockDownloadHistoryRepository } from '#mocks/repositories/downloadHistory'
import { MockDownloadSettingsRepository } from '#mocks/repositories/downloadSettings'
import { MockFeatureSettingsRepository } from '#mocks/repositories/fetureSettings'
import { MockFilenameSettingRepository } from '#mocks/repositories/filenameSetting'
import { MockDownloadMediaFile } from '#mocks/useCases/downloadMediaFile'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { DownloadTweetMedia } from './downloadTweetMedia'

describe('DownloadTweetMedia', () => {
  const mockDownloadHistoryRepo = new MockDownloadHistoryRepository()
  const mockFilenameSettingRepo = new MockFilenameSettingRepository()
  const mockDownloadSettingsRepo = new MockDownloadSettingsRepository()
  const mockFeatureSettingsRepo = new MockFeatureSettingsRepository()
  const mockDownloadMediaFile = new MockDownloadMediaFile()
  const mockTweetResponseCache = new MockTweetResponseCache()
  const mockEventPublisher = new MockEventPublisher()

  const downloadTweetMedia = new DownloadTweetMedia({
    downloadHistoryRepo: mockDownloadHistoryRepo,
    filenameSettingRepo: mockFilenameSettingRepo,
    downloadSettingsRepo: mockDownloadSettingsRepo,
    featureSettingsRepo: mockFeatureSettingsRepo,
    downloaderBuilder: () => mockDownloadMediaFile,
    eventPublisher: mockEventPublisher,
    tweetCacheRepo: mockTweetResponseCache,
  })

  const mockTweetUser = new TweetUser({
    userId: 'user123',
    displayName: 'Test User',
    screenName: 'testuser',
    isProtected: false,
  })

  const mockTweet = new Tweet({
    content: '',
    id: '123',
    createdAt: new Date(),
    hashtags: ['test'],
    user: mockTweetUser,
    images: [
      new TweetMedia({
        url: 'https://pbs.twimg.com/media/ok.jpg',
        type: 'photo',
        index: 0,
      }),
    ],
    videos: [],
  })

  const mockTweetInfo = new TweetInfo({
    screenName: 'testuser',
    tweetId: '123',
  })

  afterEach(() => jest.restoreAllMocks())
  const run = () => downloadTweetMedia.process({ tweetInfo: mockTweetInfo })

  it('downloads the original media from the session', async () => {
    jest
      .spyOn(mockTweetResponseCache, 'get')
      .mockResolvedValue(toSuccessResult(mockTweet))
    const save = jest
      .spyOn(mockDownloadHistoryRepo, 'save')
      .mockResolvedValue(undefined)
    const dispatch = jest
      .spyOn(mockDownloadMediaFile, 'process')
      .mockResolvedValue(undefined)
    expect(await run()).toBe(true)
    expect(dispatch.mock.calls[0][0].target.mapBy(p => p.url)).toBe(
      'https://pbs.twimg.com/media/ok?format=jpg&name=orig'
    )
    expect(save).toHaveBeenCalledTimes(1)
  })
  it.each([
    toSuccessResult(undefined),
    toErrorResult<undefined>(new Error('session unavailable')),
  ])('does not attempt a fallback on cache miss or error %#', async result => {
    jest.spyOn(mockTweetResponseCache, 'get').mockResolvedValue(result)
    const notify = jest.spyOn(mockEventPublisher, 'publish')
    const dispatch = jest.spyOn(mockDownloadMediaFile, 'process')
    const save = jest.spyOn(mockDownloadHistoryRepo, 'save')
    expect(await run()).toBe(false)
    expect(notify).toHaveBeenCalledWith(expect.any(TweetApiFailed))
    expect(dispatch).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
  it('does not mark failed downloads as saved', async () => {
    jest
      .spyOn(mockTweetResponseCache, 'get')
      .mockResolvedValue(toSuccessResult(mockTweet))
    jest
      .spyOn(mockDownloadMediaFile, 'process')
      .mockRejectedValue(new Error('download blocked'))
    const save = jest.spyOn(mockDownloadHistoryRepo, 'save')
    expect(await run()).toBe(false)
    expect(save).not.toHaveBeenCalled()
  })
})
