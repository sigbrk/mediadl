import { DownloadConfig } from '#domain/valueObjects/downloadConfig'
import ConflictAction from '#enums/ConflictAction'
import { BrowserDownloadFile } from './browserDownloadFile'
import { downloads } from 'webextension-polyfill'

const command = (url: string) => ({
  target: new DownloadConfig({
    url,
    filename: 'history.json',
    saveAs: true,
    conflictAction: ConflictAction.Uniquify,
  }),
})
const useCase = new BrowserDownloadFile()
afterEach(() => jest.restoreAllMocks())
it('rejects remote URLs before starting an export', async () => {
  const download = jest.spyOn(downloads, 'download')
  expect(
    await useCase.process(command('https://example.org/test.json'))
  ).toBeInstanceOf(Error)
  expect(download).not.toHaveBeenCalled()
})
it.each(['complete', 'interrupted'])(
  'revokes the matching blob after %s',
  async current => {
    const url = 'blob:moz-extension://test/1234'
    const revoke = jest
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined)
    jest.spyOn(downloads, 'download').mockResolvedValue(12)
    downloads.onChanged = {
      addListener: jest.fn(),
      removeListener: jest.fn(),
      hasListener: jest.fn(),
    }
    const add = jest
      .spyOn(downloads.onChanged, 'addListener')
      .mockImplementation(() => undefined)
    const remove = jest
      .spyOn(downloads.onChanged, 'removeListener')
      .mockImplementation(() => undefined)
    expect(await useCase.process(command(url))).toBeUndefined()
    const [update] = add.mock.calls[0]
    update({ id: 11, state: { current } })
    expect(revoke).not.toHaveBeenCalled()
    update({ id: 12, state: { current } })
    expect(revoke).toHaveBeenCalledWith(url)
    expect(remove).toHaveBeenCalledWith(update)
  }
)
