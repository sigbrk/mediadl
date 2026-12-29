/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { Factory } from '#domain/factories/base'
import type { IDownloadRecordRepository } from '#domain/repositories/downloadRecord'
import { DownloadRecordNotFound } from '#domain/repositories/downloadRecord'
import { DownloadConfig } from '#domain/valueObjects/downloadConfig'
import { DownloadRecord } from '#domain/valueObjects/downloadRecord'
import { TweetInfo } from '#domain/valueObjects/tweetInfo'
import type { DownloadRecordItem } from '#libs/idb/download/schema'
import { ensureError } from '#utils/error'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { storage } from 'webextension-polyfill'

const keyFor = (id: number) => 'download:' + id
type Session = Pick<typeof storage.session, 'get' | 'set' | 'remove'>

export class SessionDownloadRecordRepository implements IDownloadRecordRepository {
  constructor(private readonly session: Session = storage.session) {}

  async getById(id: number): AsyncResult<DownloadRecord> {
    try {
      const key = keyFor(id)
      const item = (await this.session.get(key))[key] as
        | DownloadRecordItem
        | undefined
      if (!item) return toErrorResult(new DownloadRecordNotFound(id))
      return toSuccessResult(itemToDownloadRecord(item))
    } catch (error) {
      return toErrorResult(ensureError(error))
    }
  }

  async save(record: DownloadRecord): Promise<UnsafeTask> {
    try {
      const item = downloadRecordToItem(record)
      await this.session.set({ [keyFor(item.id)]: item })
    } catch (error) {
      return ensureError(error)
    }
  }

  async removeById(id: number): Promise<UnsafeTask> {
    try {
      await this.session.remove(keyFor(id))
    } catch (error) {
      return ensureError(error)
    }
  }
}

const itemToDownloadRecord: Factory<
  DownloadRecordItem,
  DownloadRecord
> = item =>
  new DownloadRecord({
    downloadConfig: new DownloadConfig({
      conflictAction: item.conflictAction,
      filename: item.filename,
      saveAs: item.saveAs,
      url: item.url,
    }),
    downloadId: item.id,
    tweetInfo: new TweetInfo(item.tweetInfo),
    recordedAt: new Date(item.recordedAt),
  })

const downloadRecordToItem: Factory<
  DownloadRecord,
  DownloadRecordItem
> = record =>
  record.mapBy(props => ({
    id: props.downloadId,
    recordedAt: props.recordedAt.getTime(),
    tweetInfo: props.tweetInfo.mapBy(props => props),
    ...props.downloadConfig.mapBy(props => props),
  }))
