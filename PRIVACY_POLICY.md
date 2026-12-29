# MediaDL privacy policy

MediaDL has no telemetry, remote crash reporting, installation registration, uninstall callback, custom update server, cloud settings sync or external downloader integration.

## What the add-on reads

On HTTPS pages at `x.com`, `twitter.com`, `mobile.twitter.com` and `tweetdeck.twitter.com`, the add-on reads the page structure to place its download buttons. It observes selected fetch and XMLHttpRequest responses that X already requested. These can include timeline, search, bookmark, like, notification and protected-post data. The extension parses them locally. It does not read login cookies or make additional API requests for posts.

## What stays on the device

- Firefox session storage holds media URLs and metadata for up to 500 recently observed posts. This includes post IDs, timestamps, hashtags, author IDs and names, protection status and media availability. It excludes full response bodies, post text and alt text. **About → Clean Cache** clears this cache.
- Pending download records in session storage contain the download ID, URL, filename and corresponding post information. The extension removes these on completion. Session storage is discarded when Firefox exits.
- Settings and download history persist locally. History records the post ID, author, hashtags, media type and timestamps when Firefox accepts the downloads. No thumbnail URL is added to new history entries. Imported history can include additional fields. History exports are local JSON files and may contain sensitive information.
- Firefox manages downloaded files and its own downloads list separately.

## What leaves the device

A click or an enabled keyboard shortcut asks Firefox to download media over HTTPS from `pbs.twimg.com` or `video.twimg.com`. X's servers receive those requests, including the user's IP address. Firefox handles requests and redirects. Following a post, author or GitHub link opens the destination in the browser. MediaDL sends no reports to the fork maintainer or upstream developer.

## Permissions

The add-on requests access to the four sites above, **downloads** for media and history exports, **storage** for settings and session data, and **notifications** for errors. It does not query Firefox's download history or inspect other add-ons. Its extension pages use a content security policy with `connect-src 'none'`. The injected observer runs in the site's own page context.
