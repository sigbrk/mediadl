/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getText as i18n } from '#libs/i18n'
import { getFullVersion, getName } from '#utils/runtime'
import { Box, Button, HStack, Icon, Link, Stack, Text } from '@chakra-ui/react'
import type { JSX } from 'react'
import React, { memo, useState } from 'react'
import { FaBroom, FaCheck, FaXmark } from 'react-icons/fa6'

const ExtensionInformation = () => (
  <Stack>
    <Text fontSize={'1.5em'}>{getName()}</Text>
    <Text color={'gray.400'}>
      {i18n('Version', 'options:about')} {getFullVersion()}
    </Text>
  </Stack>
)

type ExternalLinkProps = {
  name: string
  href: string
  icon?: React.ElementType
}

const ExternalLink = memo(({ name, href, icon }: ExternalLinkProps) => (
  <Box>
    <Link
      isExternal
      href={href}
      textTransform={'capitalize'}
      data-testid="information-link"
    >
      {icon ? <Icon boxSize={'6'} as={icon} /> : <></>}
      {name}
    </Link>
  </Box>
))

const Links = () => (
  <Stack data-testid="information-links">
    <ExternalLink name="GitHub" href="https://github.com/sigbrk/mediadl" />
    <ExternalLink
      name={i18n('Privacy policy', 'options:about')}
      href="https://github.com/sigbrk/mediadl/blob/main/PRIVACY_POLICY.md"
    />
    <ExternalLink
      name={i18n('Report issues', 'options:about')}
      href="https://github.com/sigbrk/mediadl/issues"
    />
  </Stack>
)

type ActionsProps = {
  cleanCache: () => Promise<UnsafeTask>
}

type CleanState = 'idle' | 'processing' | 'success' | 'failed'

const cleanStateIcon: Record<Exclude<CleanState, 'processing'>, JSX.Element> = {
  idle: <Icon as={FaBroom} />,
  success: <Icon as={FaCheck} color={'brand.green'} />,
  failed: <Icon as={FaXmark} color={'brand.red'} />,
}

const CleanCacheButton = ({ cleanCache }: ActionsProps) => {
  const [state, setState] = useState<CleanState>('idle')

  const handleClick = async () => {
    setState('processing')
    const error = await cleanCache()
    setState(error ? 'failed' : 'success')
  }

  return (
    <Button
      colorScheme="gray"
      onClick={handleClick}
      isLoading={state === 'processing'}
      leftIcon={
        state === 'processing' ? undefined : (
          <span data-testid="clean-cache-state-icon" data-state={state}>
            {cleanStateIcon[state]}
          </span>
        )
      }
      data-testid="clean-cache-btn"
    >
      {i18n('Clean Cache', 'options:about')}
    </Button>
  )
}

const Actions = ({ cleanCache }: ActionsProps) => (
  <HStack>
    <CleanCacheButton cleanCache={cleanCache} />
  </HStack>
)

const About = ({ cleanCache }: ActionsProps) => {
  return (
    <Stack p={'1.5rem'} spacing={10}>
      <ExtensionInformation />
      <Actions cleanCache={cleanCache} />
      <Links />
    </Stack>
  )
}

export default About
