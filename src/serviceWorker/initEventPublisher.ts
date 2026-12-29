/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { DomainEventPublisher } from '#domain/eventPublisher'
import {
  cleanDownloadRecord as cleanDownloadRecordHandler,
  notifyDownloadInterrupted,
  notifyTweetApiError,
  openFailedTweetInNewTab,
  openTweetOfFailedDownloadInNewTab,
  recordDispatchedDownloadConfiguration,
  retryFailedDownload,
  showUpdateMessageInConsole,
} from '#eventHandlers'
import { getNotifier } from '#infra/browserNotifier'
import { getEventPublisher } from '#infra/eventPublisher'
import { BrowserDownloadMediaFile } from '#infra/useCases/browserDownloadMediaFile'
import { downloadRecordRepo, downloadSettingsRepo } from '#provider'

const initEventPublisher = (eventPublisher?: DomainEventPublisher) => {
  const publisher = eventPublisher ?? getEventPublisher()
  const notifier = getNotifier()

  const cleanDownloadRecord = cleanDownloadRecordHandler(downloadRecordRepo)
  publisher
    .register('runtime:status:updated', showUpdateMessageInConsole)
    .register('download:status:dispatched:browser', [
      recordDispatchedDownloadConfiguration(downloadRecordRepo),
    ])
    .register('download:status:completed', [cleanDownloadRecord])
    .register('download:status:interrupted', [
      notifyDownloadInterrupted(notifier, downloadRecordRepo),
    ])
    .register('api:twitter:failed', [notifyTweetApiError(notifier)])
    .register('notification:downloadFailed:self:closed', cleanDownloadRecord)
    .register('notification:downloadFailed:retryButton:clicked', [
      retryFailedDownload(
        downloadSettingsRepo,
        downloadRecordRepo,
        params =>
          new BrowserDownloadMediaFile(params.targetTweet, params.shouldPrompt)
      ),
      cleanDownloadRecord,
    ])
    .register('notification:downloadFailed:viewButton:clicked', [
      openTweetOfFailedDownloadInNewTab(downloadRecordRepo),
      cleanDownloadRecord,
    ])
    .register('notification:tweetFetchError:self:closed', [])
    .register(
      'notification:tweetFetchError:self:clicked',
      openFailedTweetInNewTab
    )
    .register(
      'notification:tweetFetchError:viewButton:clicked',
      openFailedTweetInNewTab
    )
    .register('download:status:failed:browser', [
      // TODO: Handle brower download failed event
    ])
}

export default initEventPublisher
