/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { ISettingsRepository } from '#domain/repositories/settings'
import type { DownloadSettings } from '#schema'
import useSettingsStore from './useSettingsStore'

type Toggler = Record<keyof DownloadSettings, () => Promise<void>>

const useDownloadSettings = (
  downloadSettingsRepo: ISettingsRepository<DownloadSettings>
): {
  settings: DownloadSettings
  toggler: Toggler
} => {
  const downloadSettings = useSettingsStore(downloadSettingsRepo)

  const toggleAskWhereToSave = () =>
    downloadSettingsRepo.save({
      askWhereToSave: !downloadSettings.askWhereToSave,
    })

  return {
    settings: downloadSettings,
    toggler: {
      askWhereToSave: toggleAskWhereToSave,
    },
  }
}

export default useDownloadSettings
