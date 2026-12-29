import PACKAGE from './package.json' with { type: 'json' }
import baseConfig from './webpack.common.config.mjs'
import { getTarget } from './webpack/utils.mjs'
import { WebextI18nPlugin } from '@media-harvest/webext-i18n-loader'
import browserslist from 'browserslist'
import CopyPlugin from 'copy-webpack-plugin'
import { resolve } from 'path'
import semver from 'semver'
import { merge } from 'webpack-merge'

const { version } = PACKAGE

const appendFirefoxSpecificManifestAttributes = manifest => {
  const browsers = browserslist()
  const firefoxVersions = browsers
    .filter(browser => browser.startsWith('firefox'))
    .map(browser => browser.replace('firefox ', ''))
    .map(browser => parseInt(browser, 10))

  const minFirefoxVersion = semver.minVersion(
    JSON.stringify(Math.min(...firefoxVersions)),
    {
      loose: true,
    }
  )

  return {
    ...manifest,
    ...{
      browser_specific_settings: {
        gecko: {
          ...manifest.browser_specific_settings.gecko,
          strict_min_version: `${minFirefoxVersion.major}.${minFirefoxVersion.minor}`,
        },
      },
    },
  }
}

/**
 * @param {unknown} manifest
 * @returns
 */
const appendChromiumMinimumVersion = manifest => {
  const browsers = browserslist()
  const chromeVersions = browsers
    .filter(browser => browser.startsWith('chrome'))
    .map(browser => browser.replace('chrome ', ''))
    .map(browser => parseInt(browser, 10))

  const minChromeVersion = semver.minVersion(
    JSON.stringify(Math.min(...chromeVersions)),
    {
      loose: true,
    }
  )

  return {
    ...manifest,
    minimum_chrome_version: minChromeVersion.major.toString(),
  }
}

/**
 * Webpack configuration function
 * @param {Record<string, boolean | string>} env - Environment variables passed to webpack
 * @param {import('webpack').WebpackOptionsNormalized} argv - Webpack CLI arguments
 * @returns {import('webpack').Configuration} Webpack configuration object
 */
export default (env, argv) => {
  const VERSION = version
  const BROWSER = getTarget(env)
  const VERSION_NAME = `${VERSION} (${BROWSER})`
  const isFirefox = BROWSER === 'firefox'
  const isChrome = BROWSER === 'chrome'
  const isEdge = BROWSER === 'edge'
  const isChromium = isChrome || isEdge

  return merge(baseConfig(env, argv), {
    name: 'service',
    output: {
      chunkFormat: false,
    },
    entry: {
      sw: resolve('./src/serviceWorker/sw.ts'),
      pages: resolve('./src/pages/index.tsx'),
    },
    module: {
      rules: [
        {
          test: /\.(sa|sc|c)ss$/,
          use: ['style-loader', 'css-loader', 'sass-loader'],
        },
      ],
    },
    plugins: [
      new WebextI18nPlugin({
        poDir: resolve(process.cwd(), 'locales'),
      }),
      new CopyPlugin({
        patterns: [
          {
            from: isChromium ? 'manifest.json' : 'manifest_firefox_v3.json',
            context: 'src',
            to: 'manifest.json',
            transform: content => {
              let manifest = JSON.parse(content.toString())

              manifest['version'] = VERSION
              manifest['version_name'] = VERSION_NAME

              if (isChromium) {
                manifest = appendChromiumMinimumVersion(manifest)
              }

              if (isFirefox)
                manifest = appendFirefoxSpecificManifestAttributes(manifest)
              return Buffer.from(JSON.stringify(manifest))
            },
          },
          {
            from: 'assets/icons/*.png',
            context: 'src',
            to: 'assets/icons/[name][ext]',
          },
          {
            from: 'pages/*.html',
            context: 'src',
            to: '[name][ext]',
          },
        ],
      }),
    ],
  })
}
