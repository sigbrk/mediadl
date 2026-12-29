/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type {
  DownloadSettings,
  FeatureSettings,
  V4FilenameSettings,
} from '#schema'

export interface LocalStorageSchema
  extends FeatureSettings, DownloadSettings, V4FilenameSettings {}
