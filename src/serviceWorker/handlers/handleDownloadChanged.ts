/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { DomainEventPublisher } from '#domain/eventPublisher'
import DownloadCompleted from '#domain/events/DownloadCompleted'
import DownloadInterrupted from '#domain/events/DownloadInterrupted'
import type { IDownloadRecordRepository } from '#domain/repositories/downloadRecord'
import {
  isDownloadCompleted,
  isDownloadInterrupted,
} from '#utils/downloadState'
import type { Downloads } from 'webextension-polyfill'

export const handleDownloadChanged = (
  downloadRecordRepo: IDownloadRecordRepository,
  publisher: DomainEventPublisher
): ListenerOf<Downloads.Static['onChanged']> => {
  return async downloadDelta => {
    // Only focus on state.
    const { state: downloadStateDelta } = downloadDelta
    if (!downloadStateDelta) return

    // Only consult our own pending records. Never query Firefox's download history.
    const { value: record } = await downloadRecordRepo.getById(downloadDelta.id)
    if (!record) return

    if (isDownloadCompleted(downloadStateDelta)) {
      await publisher.publish(new DownloadCompleted(downloadDelta.id))
      return
    }

    if (isDownloadInterrupted(downloadStateDelta)) {
      await publisher.publish(
        new DownloadInterrupted(
          downloadDelta.id,
          downloadDelta.error?.current ?? 'unknown'
        )
      )
      return
    }
  }
}

export default handleDownloadChanged
