/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import type { IDownloadHistoryRepository } from '#domain/repositories/downloadHistory'
import type { IPortableDownloadHistoryRepository } from '#domain/repositories/portableDownloadHistory'
import type { ISettingsRepository } from '#domain/repositories/settings'
import type { ITweetCache } from '#domain/repositories/tweet'
import type { DownloadFileUseCase } from '#domain/useCases/downloadFile'
import type { SearchDownloadHistory } from '#domain/useCases/searchDownloadHistory'
import type { SearchTweetIdsByHashTags } from '#domain/useCases/searchTweetIdsByHashtags'
import type { FilenameSetting } from '#domain/valueObjects/filenameSetting'
import { getText as i18n } from '#libs/i18n'
import About from '#pages/components/About'
import FeatureOptions from '#pages/components/FeatureOptions'
import GeneralOptions from '#pages/components/GeneralOptions'
import HistoryTable from '#pages/components/History'
import SideMenu from '#pages/components/SideMenu'
import { Path, useOptionsPath } from '#pages/routes'
import { DownloadSettings, FeatureSettings } from '#schema'
import {
  Container,
  ContainerProps,
  HStack,
  Heading,
  Stack,
} from '@chakra-ui/react'
import type { JSX } from 'react'
import React from 'react'

type ContentProps = {
  title: string
  children?: JSX.Element
  maxW?: ContainerProps['maxWidth']
}

const Content = (props: ContentProps) => {
  return (
    <Container
      fontSize={'lg'}
      pt={10}
      pb={10}
      flex={1}
      maxW={props.maxW || '80ch'}
    >
      <Stack maxH={'full'}>
        <Heading p={'1.5rem'}>{props.title}</Heading>
        {props.children}
      </Stack>
    </Container>
  )
}

type RepoProvider = {
  downloadSettingsRepo: ISettingsRepository<DownloadSettings>
  filenameSettingsRepo: ISettingsRepository<FilenameSetting>
  featureSettingsRepo: ISettingsRepository<FeatureSettings>
  portableDownloadHistoryRepo: IPortableDownloadHistoryRepository
  downloadHistoryRepo: IDownloadHistoryRepository
  tweetResponseCache: ITweetCache
}

type UseCaseProvider = {
  searchDownloadHistory: SearchDownloadHistory
  searchTweetIdsByHashtags: SearchTweetIdsByHashTags
  browserDownload: DownloadFileUseCase
}

type InfraProvider = RepoProvider & UseCaseProvider

const App = ({
  downloadSettingsRepo,
  filenameSettingsRepo,
  featureSettingsRepo,
  searchDownloadHistory,
  searchTweetIdsByHashtags,
  portableDownloadHistoryRepo,
  downloadHistoryRepo,
  browserDownload,
  tweetResponseCache,
}: InfraProvider) => {
  const path = useOptionsPath()
  return (
    <HStack flex={1} spacing={0} overflow={'hidden'}>
      <SideMenu />
      <Stack flex={1} height={'full'} overflow={'auto'}>
        {path === Path.General && (
          <Content title={i18n('General', 'options:sideMenu')}>
            <GeneralOptions
              downloadSettingsRepo={downloadSettingsRepo}
              filenameSettingsRepo={filenameSettingsRepo}
            />
          </Content>
        )}
        {path === Path.Features && (
          <Content title={i18n('Features', 'options:sideMenu')}>
            <FeatureOptions featureSettingsRepo={featureSettingsRepo} />
          </Content>
        )}
        {path === Path.History && (
          <Content title={i18n('History', 'options:sideMenu')} maxW={'150ch'}>
            <HistoryTable
              searchDownloadHistory={searchDownloadHistory}
              searchTweetIdsByHashtags={searchTweetIdsByHashtags}
              portableDownloadHistoryRepo={portableDownloadHistoryRepo}
              downloadHistoryRepo={downloadHistoryRepo}
              browserDownload={browserDownload}
            />
          </Content>
        )}
        {path === Path.About && (
          <Content title={i18n('About', 'options:sideMenu')}>
            <About cleanCache={() => tweetResponseCache.clean()} />
          </Content>
        )}
      </Stack>
    </HStack>
  )
}

export default App
