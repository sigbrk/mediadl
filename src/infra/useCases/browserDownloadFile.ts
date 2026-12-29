/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type {
  DownloadFileCommand,
  DownloadFileUseCase,
} from '#domain/useCases/downloadFile'
import { downloadConfigToBrowserDownloadOptions } from '#mappers/downloadConfig'
import { ensureError } from '#utils/error'
import { isObjectUrl } from '#utils/url'
import { type Downloads, downloads } from 'webextension-polyfill'

// History export is the only non-media download. Its URL is created by the options page.
export class BrowserDownloadFile implements DownloadFileUseCase {
  async process(command: DownloadFileCommand): Promise<UnsafeTask> {
    const options = downloadConfigToBrowserDownloadOptions(command.target)
    const { url } = options
    if (!isObjectUrl(url)) return new Error('Expected a local history file')
    try {
      const id = await downloads.download(options)
      if (typeof id !== 'number') throw new Error('Export failed')
      const release: ListenerOf<Downloads.Static['onChanged']> = delta => {
        if (
          delta.id !== id ||
          !['complete', 'interrupted'].includes(delta.state?.current ?? '')
        )
          return
        downloads.onChanged.removeListener(release)
        URL.revokeObjectURL(url)
      }
      downloads.onChanged.addListener(release)
    } catch (error) {
      URL.revokeObjectURL(url)
      return ensureError(error)
    }
  }
}
