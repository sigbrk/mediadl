/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { IDBDownloadHistoryRepository } from '#infra/repositories/IDBDownloadHistory'
import { IDBPortableDownloadHistoryRepository } from '#infra/repositories/IDBPortableDownloadHistory'
import { SessionDownloadRecordRepository } from '#infra/repositories/SessionDownloadRecord'
import { DownloadSettingsRepository } from '#infra/repositories/downloadSettings'
import { FeatureSettingsRepository } from '#infra/repositories/featureSettings'
import { V4FilenameSettingsRepository } from '#infra/repositories/filenameSettings'
import { downloadIDB } from '#libs/idb/download/db'
import { localWebExtStorage } from './proxy'

export const filenameSettingsRepo = new V4FilenameSettingsRepository(
  localWebExtStorage
)

// Local
export const downloadSettingsRepo = new DownloadSettingsRepository(
  localWebExtStorage
)
export const featureSettingsRepo = new FeatureSettingsRepository(
  localWebExtStorage
)

export const downloadHistoryRepo = new IDBDownloadHistoryRepository(downloadIDB)
export const downloadRecordRepo = new SessionDownloadRecordRepository()
export const portableDownloadRepo = new IDBPortableDownloadHistoryRepository(
  downloadIDB
)
