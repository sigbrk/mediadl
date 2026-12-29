import { MockEventPublisher } from '#mocks/eventPublisher'
import { MockDownloadRecordRepo } from '#mocks/repositories/downloadRecord'
import { toErrorResult, toSuccessResult } from '#utils/result'
import { generateDownloadRecord } from '#utils/test/downloadRecord'
import handleDownloadChanged from './handleDownloadChanged'

it.each([
  ['complete', 'download:status:completed'],
  ['interrupted', 'download:status:interrupted'],
])('handles only extension-owned %s downloads', async (current, name) => {
  const publisher = new MockEventPublisher()
  const publish = jest.spyOn(publisher, 'publish')
  const records = new MockDownloadRecordRepo()
  const handler = handleDownloadChanged(records, publisher)
  const get = jest
    .spyOn(records, 'getById')
    .mockResolvedValueOnce(toErrorResult(new Error('unrelated download')))
    .mockResolvedValueOnce(toSuccessResult(generateDownloadRecord()))
  const state = { current, previous: 'in_progress' }
  await handler({ id: 1, state })
  expect(publish).not.toHaveBeenCalled()
  await handler({ id: 2, state })
  expect(get).toHaveBeenLastCalledWith(2)
  expect(publish).toHaveBeenCalledWith(expect.objectContaining({ name }))
})
