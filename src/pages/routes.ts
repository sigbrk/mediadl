/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { useSyncExternalStore } from 'react'

export const enum Path {
  General = '/',
  Features = '/features',
  History = '/history',
  About = '/about',
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function getPath(): Path {
  const path = window.location.hash.slice(1)
  switch (path) {
    case Path.Features:
    case Path.History:
    case Path.About:
      return path
    default:
      return Path.General
  }
}
export const useOptionsPath = () => useSyncExternalStore(subscribe, getPath)
