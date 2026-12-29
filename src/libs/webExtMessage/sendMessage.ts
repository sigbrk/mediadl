/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import {
  WebExtAction,
  WebExtMessage,
  WebExtMessageErrorResponse,
  WebExtMessagePayloadResponse,
  WebExtMessageResponse,
} from './messages/base'
import { runtime } from 'webextension-polyfill'

/**
 * A wrapper around `runtime.sendMessage` to send messages to background script.
 *
 * `runtime.sendMessage` is a basically a syntactic sugar over
 * connect() + postMessage() + auto-disconnect.
 * The convenience wrapper hides the overhead, but it's still there.
 *
 * TODO: Use long-lived connection with `runtime.coneect()` and `port.postMessage()`.
 * Legacy workflow should be fully asynchronous or event-driven.
 */
export const sendMessage = async <
  Action extends WebExtAction,
  Payload extends LiteralObject = never,
  ResponsePayload extends LiteralObject = never,
>(
  message: WebExtMessage<Action, Payload, ResponsePayload>
): Promise<
  | (keyof ResponsePayload extends string
      ? WebExtMessagePayloadResponse<ResponsePayload>
      : WebExtMessageResponse)
  | WebExtMessageErrorResponse
> => {
  return runtime.sendMessage(message.toObject())
}
