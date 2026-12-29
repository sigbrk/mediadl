/**
 * @jest-environment jsdom
 */
import { Path, useOptionsPath } from '#pages/routes'
import theme from '#pages/themes'
import SideMenu from './SideMenu'
import { ChakraProvider } from '@chakra-ui/react'
import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import React from 'react'

jest.mock('@chakra-ui/react', () => {
  return {
    __esModule: true,
    ...jest.requireActual('@chakra-ui/react'),
    useBreakpointValue: () => 'inherit',
  }
})

describe('unit test for SideMenu component', () => {
  afterAll(() => {
    jest.resetAllMocks()
    jest.restoreAllMocks()
  })

  const CurrentRoute = () => (
    <output data-testid="current-route">{useOptionsPath()}</output>
  )
  const tree = (
    <ChakraProvider theme={theme}>
      <SideMenu />
      <CurrentRoute />
    </ChakraProvider>
  )
  it.each([
    ['general', Path.General],
    ['features', Path.Features],
    ['history', Path.History],
    ['about', Path.About],
  ])('navigates to %s locally', async (item, target) => {
    render(tree)
    const link = screen.getByTestId('nav-item-' + item)
    expect(link).toHaveAttribute('href', '#' + target)
    await userEvent.click(link)
    await waitFor(() =>
      expect(screen.getByTestId('current-route')).toHaveTextContent(target)
    )
  })
  it('opens and closes the menu', async () => {
    const { container } = render(tree)
    expect(container).toMatchSnapshot()
    await userEvent.click(screen.getByTestId('side-menu-burger'))
    await userEvent.click(screen.getByTestId('side-menu-dimmed'))
  })
})
