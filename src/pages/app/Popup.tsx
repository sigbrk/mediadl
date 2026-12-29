/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getText as i18n } from '#libs/i18n'
import PopupFeatureBlock, {
  type PopupFeatureBlockProps,
} from '#pages/components/PopupFeatureBlock'
import { getName } from '#utils/runtime'
import {
  Button,
  HStack,
  Heading,
  Icon,
  IconButton,
  Stack,
} from '@chakra-ui/react'
import React from 'react'
import { IoMdSettings } from 'react-icons/io'
import { runtime, tabs } from 'webextension-polyfill'

const Popup = (props: PopupFeatureBlockProps) => (
  <Stack p={4} spacing={5}>
    <HStack justify="space-between">
      <Heading size="md">{getName()}</Heading>
      <IconButton
        aria-label={i18n('General', 'options:sideMenu')}
        variant="ghost"
        color="white"
        icon={<Icon boxSize={6} as={IoMdSettings} />}
        onClick={() => runtime.openOptionsPage()}
        data-testid="navbar-options"
      />
    </HStack>
    <PopupFeatureBlock {...props} />
    <Button
      colorScheme="teal"
      data-testid="navbar-history"
      onClick={() =>
        tabs.create({ url: runtime.getURL('index.html#/history') })
      }
    >
      {i18n('History', 'options:sideMenu')}
    </Button>
  </Stack>
)
export default Popup
