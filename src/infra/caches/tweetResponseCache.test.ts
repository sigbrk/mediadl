import { Tweet } from '#domain/valueObjects/tweet'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import { TweetUser } from '#domain/valueObjects/tweetUser'
import { TweetResponseCache } from './tweetResponseCache'

const tweet = (id: string) =>
  Tweet.create({
    id,
    createdAt: new Date(12345678),
    hashtags: ['tag'],
    content: 'private text',
    user: TweetUser.create({
      screenName: 'user',
      displayName: 'User',
      userId: '456',
      isProtected: true,
    }),
    images: [
      TweetMedia.create({
        url: 'https://pbs.twimg.com/media/a.jpg',
        type: 'photo',
        index: 0,
        altText: 'private alt',
      }),
    ],
    videos: [
      TweetMedia.create({
        url: 'https://video.twimg.com/b.mp4',
        type: 'video',
        index: 1,
      }),
    ],
  })
function setup() {
  const data: Record<string, unknown> = {}
  const session = {
    async get(key: string) {
      return { [key]: data[key] }
    },
    async set(values: Record<string, unknown>) {
      Object.assign(data, structuredClone(values))
    },
    async remove(keys: string[]) {
      for (const key of keys) delete data[key]
    },
  }
  return {
    data,
    cache: new TweetResponseCache(session),
    restart: () => new TweetResponseCache(session),
  }
}
it('retains only session metadata for media, without post or alt text', async () => {
  const { data, cache } = setup()
  expect(
    await cache.saveAll(tweet('1'), tweet('2'), tweet('1'))
  ).toBeUndefined()
  expect(JSON.stringify(data)).not.toMatch(/private|content|altText/)
  const { value } = await cache.get('1')
  expect(value?.availableMedias).toHaveLength(2)
  expect(value?.user.isProtected).toBe(true)
  expect(value?.mapBy(p => p.createdAt)).toEqual(new Date(12345678))
  expect(value?.content).toBe('')
  expect((await cache.get('2')).value?.id).toBe('2')
  await cache.clean()
  expect((await cache.get('1')).value).toBeUndefined()
  expect(Object.keys(data)).toHaveLength(0)
})
it('rejects invalid stored data', async () => {
  const { data, cache } = setup()
  await cache.save(tweet('1'))
  data['media:1'] = { id: '1' }
  expect((await cache.get('1')).error).toBeInstanceOf(Error)
})
it('bounds the cache across concurrent batches and worker restarts', async () => {
  const { cache, restart } = setup()
  await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      cache.saveAll(
        ...Array.from({ length: 150 }, (_, j) => tweet(String(i * 150 + j)))
      )
    )
  )
  await restart().save(tweet('600'))
  expect((await cache.get('0')).value).toBeUndefined()
  expect((await restart().get('599')).value?.id).toBe('599')
})
