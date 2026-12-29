/** @jest-environment jsdom */
import { MockFeatureSettingsRepository } from '#mocks/repositories/fetureSettings'
import Popup from './Popup'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import 'core-js/stable/structured-clone'
import React from 'react'
import { runtime, storage, tabs } from 'webextension-polyfill'

it('opens settings and local history without outbound links', async () => {
  jest
    .spyOn(storage.onChanged, 'addListener')
    .mockImplementation(() => undefined)
  jest
    .spyOn(runtime, 'getURL')
    .mockImplementation(path => 'moz-extension://local/' + path)
  const { container } = render(
    <Popup featureSettingsRepo={new MockFeatureSettingsRepository()} />
  )
  const user = userEvent.setup({ delay: null })
  expect(container.querySelector('a[href]')).toBeNull()
  await user.click(screen.getByTestId('navbar-options'))
  expect(runtime.openOptionsPage).toHaveBeenCalled()
  await user.click(screen.getByTestId('navbar-history'))
  expect(tabs.create).toHaveBeenCalledWith({
    url: 'moz-extension://local/index.html#/history',
  })
})
