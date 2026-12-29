/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://x.com/"}
 */
import { downloadFromButton } from '../utils/button'
import DownloadKey from './DownloadKey'
import { TweetDeckBetaKeyboardMonitor } from './tweetDeckKeyboardMonitor'
import { TwitterKeyboardMonitor } from './twitterKeyboardMonitor'

jest.mock('../utils/button', () => ({ downloadFromButton: jest.fn() }))

describe.each([
  {
    KeyboardMonitor: TweetDeckBetaKeyboardMonitor,
    downloadKey: DownloadKey.BetaTweetDeck,
  },
  { KeyboardMonitor: TwitterKeyboardMonitor, downloadKey: DownloadKey.Twitter },
])(
  'unit test for twitter keyboard monitor',
  ({ KeyboardMonitor, downloadKey }) => {
    const getElement = (query: string) => {
      const element = document.querySelector(query)
      if (!element) throw new Error(`Failed to get ${query}`)
      return element as HTMLElement
    }
    const getArticle = () => getElement('#article')
    const getButton = () => getElement('#button')
    const getInput = () => getElement('#input')
    const getTextArea = () => getElement('#textArea')
    const getEditor = () => getElement('#editor')

    let keyboardMonitor: InstanceType<typeof KeyboardMonitor>
    const pressDownloadKeyOn = (target: Element, isTrusted = true) => {
      const event = { target, isTrusted, code: downloadKey }
      keyboardMonitor.handleKeyDown(event)
      keyboardMonitor.handleKeyUp(event)
    }

    beforeEach(() => {
      keyboardMonitor = new KeyboardMonitor()
      document.body.innerHTML = `
      <article id="article" data-harvest-article>
        <button id="button" class="harvester"></button>
        <div id="editor" class="Some-Editor"></div>
      </article>
      <input id="input" />
      <textarea id="textArea"></textarea>
      `
    })

    it('ignores scripted keyboard shortcuts', () => {
      pressDownloadKeyOn(getArticle(), false)
      expect(downloadFromButton).not.toHaveBeenCalled()
    })

    afterEach(() => jest.resetAllMocks())

    it('can trigger download when the download key up', () => {
      const article = getArticle()
      article.focus()
      pressDownloadKeyOn(article)

      expect(downloadFromButton).toHaveBeenCalledExactlyOnceWith(getButton())
    })

    it('can trigger download when the focused wrapper holds the article', () => {
      // In X, the focusable tweet element wraps the article.
      const wrapper = document.createElement('div')
      wrapper.tabIndex = 0
      const article = getArticle()
      article.replaceWith(wrapper)
      wrapper.append(article)

      wrapper.focus()
      pressDownloadKeyOn(wrapper)

      wrapper.replaceWith(article)
      expect(downloadFromButton).toHaveBeenCalledExactlyOnceWith(getButton())
    })

    it.each([
      { elementName: 'input', getElement: getInput },
      { elementName: 'textarea', getElement: getTextArea },
      { elementName: 'editor', getElement: getEditor },
    ])('can ignore $elementName keyboard event', ({ getElement }) => {
      const article = getArticle()
      article.focus()
      pressDownloadKeyOn(getElement())

      expect(downloadFromButton).not.toHaveBeenCalled()
    })
  }
)
