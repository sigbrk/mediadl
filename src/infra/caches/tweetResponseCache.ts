/**
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ITweetCache } from '#domain/repositories/tweet'
import type { PropsOf } from '#domain/valueObjects/base'
import { Tweet } from '#domain/valueObjects/tweet'
import { TweetMedia } from '#domain/valueObjects/tweetMedia'
import { TweetUser } from '#domain/valueObjects/tweetUser'
import { ensureError } from '#utils/error'
import { toErrorResult, toSuccessResult } from '#utils/result'
import Joi from 'joi'
import { storage } from 'webextension-polyfill'

const mediaPropsSchema: Joi.ObjectSchema<PropsOf<TweetMedia>> = Joi.object({
  index: Joi.number().required(),
  type: Joi.valid('photo', 'thumbnail', 'video').required(),
  url: Joi.string().required(),
  available: Joi.boolean().optional().default(true),
})

const userPropsSchema: Joi.ObjectSchema<PropsOf<TweetUser>> = Joi.object({
  isProtected: Joi.boolean().optional().default(false),
  displayName: Joi.string().required(),
  screenName: Joi.string().required(),
  userId: Joi.string().required(),
})

type TweetSchema = Omit<
  PropsOf<Tweet>,
  'user' | 'images' | 'videos' | 'content'
> & {
  user: PropsOf<TweetUser>
  images: PropsOf<TweetMedia>[]
  videos: PropsOf<TweetMedia>[]
}

const tweetPropsSchema: Joi.ObjectSchema<TweetSchema> = Joi.object({
  createdAt: Joi.date().required(),
  hashtags: Joi.array().items(Joi.string()).required(),
  id: Joi.string().required(),
  images: Joi.array().items(mediaPropsSchema).required(),
  videos: Joi.array().items(mediaPropsSchema).required(),
  user: userPropsSchema.required(),
})

const INDEX = 'media-index'
const MAX_ITEMS = 500
const keyFor = (id: string) => 'media:' + id

interface Session {
  get(key: string): Promise<Record<string, unknown>>
  set(values: Record<string, unknown>): Promise<void>
  remove(keys: string[]): Promise<void>
}

function mediaMetadata(media: TweetMedia) {
  return media.mapBy(({ index, type, url, available = true }) => ({
    index,
    type,
    url,
    available,
  }))
}

function metadata(tweet: Tweet) {
  return tweet.mapBy(({ id, createdAt, hashtags, user, images, videos }) => ({
    id,
    createdAt: createdAt.toISOString(),
    hashtags,
    user: user.mapBy(({ userId, displayName, screenName, isProtected }) => ({
      userId,
      displayName,
      screenName,
      isProtected,
    })),
    images: images.map(mediaMetadata),
    videos: videos.map(mediaMetadata),
  }))
}

export class TweetResponseCache implements ITweetCache {
  // Serialize index updates across tabs. Firefox discards storage.session on exit.
  private pending: Promise<UnsafeTask> = Promise.resolve()
  constructor(private readonly session: Session = storage.session) {}

  async get(cacheId: string): AsyncResult<Tweet | undefined, Error> {
    try {
      const key = keyFor(cacheId)
      const data = (await this.session.get(key))[key]
      if (data === undefined) return toSuccessResult(undefined)
      const { value, error } = tweetPropsSchema.validate(data)
      if (error) return toErrorResult(error)
      if (value.id !== cacheId)
        return toErrorResult(new Error('Mismatched media id'))
      return toSuccessResult(
        Tweet.create({
          ...value,
          content: '',
          user: TweetUser.create(value.user),
          images: value.images.map(TweetMedia.create),
          videos: value.videos.map(TweetMedia.create),
        })
      )
    } catch (error) {
      return toErrorResult(ensureError(error))
    }
  }

  private async keys(): Promise<string[]> {
    const keys = (await this.session.get(INDEX))[INDEX]
    return Array.isArray(keys)
      ? keys.filter(key => typeof key === 'string' && key.startsWith('media:'))
      : []
  }

  save(item: Tweet) {
    return this.saveAll(item)
  }

  saveAll(...items: Tweet[]): Promise<UnsafeTask> {
    if (!items.length) return Promise.resolve()
    this.pending = this.pending
      .then(async () => {
        const updated = new Map(
          items.map(item => [keyFor(item.id), metadata(item)])
        )
        const old = await this.keys()
        const keys = [
          ...old.filter(key => !updated.has(key)),
          ...updated.keys(),
        ].slice(-MAX_ITEMS)
        const keep = new Set(keys)
        const evicted = old.filter(key => !keep.has(key))
        if (evicted.length) await this.session.remove(evicted)
        await this.session.set({
          [INDEX]: keys,
          ...Object.fromEntries([...updated].filter(([key]) => keep.has(key))),
        })
      })
      .catch(ensureError)
    return this.pending
  }

  clean(): Promise<UnsafeTask> {
    this.pending = this.pending
      .then(async () => this.session.remove([INDEX, ...(await this.keys())]))
      .catch(ensureError)
    return this.pending
  }
}
