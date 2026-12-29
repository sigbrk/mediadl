import { DownloadRecordNotFound } from '#domain/repositories/downloadRecord'
import { generateDownloadRecord } from '#utils/test/downloadRecord'
import { SessionDownloadRecordRepository } from './SessionDownloadRecord'

it('retains a pending record only in the current session, then clears it', async () => {
  const values: Record<string, unknown> = {}
  const session = {
    get: jest.fn(async () => structuredClone(values)),
    set: jest.fn(async (data: Record<string, unknown>) => {
      Object.assign(values, structuredClone(data))
    }),
    remove: jest.fn(async (key: string | string[]) => {
      delete values[String(key)]
    }),
  }
  const repo = new SessionDownloadRecordRepository(session)
  const record = generateDownloadRecord()
  const id = record.mapBy(p => p.downloadId)
  expect(await repo.save(record)).toBeUndefined()
  const restarted = new SessionDownloadRecordRepository(session)
  expect((await restarted.getById(id)).value).toEqual(record)
  await restarted.removeById(id)
  expect((await repo.getById(id)).error).toBeInstanceOf(DownloadRecordNotFound)
  expect(values).toEqual({})
})
