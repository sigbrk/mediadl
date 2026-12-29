import { setChromium } from './src/utils/test/global.js'
import '@testing-library/jest-dom'
import { TextDecoder, TextEncoder } from 'util'
import 'whatwg-fetch'

setChromium()
Object.assign(global, {
  TextDecoder,
  TextEncoder,
})

// Monkey patch for webextension-polyfill
chrome.runtime.id = 'TEST'
