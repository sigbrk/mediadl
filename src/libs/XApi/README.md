# X response parsers

The injected script observes selected X responses that the page already requested. The content script forwards them to the background parser. Only media metadata enters temporary session storage. There is no separate login or API client.

Fixture files under the parser directories are test inputs from upstream. They are excluded from Firefox builds.
