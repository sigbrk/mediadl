import type { DownloadSettings } from '#schema'
import { faker } from '@faker-js/faker/locale/en'

export const generateDownloadSettings = (): DownloadSettings => ({
  askWhereToSave: faker.datatype.boolean(),
})
