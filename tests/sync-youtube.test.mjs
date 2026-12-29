import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractChannelId,
  parseYouTubeAtomFeed,
  safeYouTubeVideoUrl,
} from '../scripts/sync-youtube.mjs';

test('extractChannelId finds externalId and channel_id patterns', () => {
  assert.equal(
    extractChannelId('{"externalId":"UC1234567890abcdefghijKL"}'),
    'UC1234567890abcdefghijKL',
  );
  assert.equal(
    extractChannelId('https://www.youtube.com/feeds/videos.xml?channel_id=UCabcdefghijklmnopqrstUV'),
    'UCabcdefghijklmnopqrstUV',
  );
  assert.equal(extractChannelId('<html>no id here</html>'), null);
});

test('safeYouTubeVideoUrl accepts only strict https watch URLs', () => {
  assert.equal(
    safeYouTubeVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  );
  assert.equal(
    safeYouTubeVideoUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    null,
  );
  assert.equal(
    safeYouTubeVideoUrl('https://evil.example/watch?v=dQw4w9WgXcQ'),
    null,
  );
  assert.equal(
    safeYouTubeVideoUrl('https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ'),
    null,
  );
  assert.equal(
    safeYouTubeVideoUrl('javascript:alert(1)'),
    null,
  );
  assert.equal(
    safeYouTubeVideoUrl('https://www.youtube.com/watch?v=short'),
    null,
  );
});

test('parseYouTubeAtomFeed extracts valid entries, decodes entities, and rejects malformed IDs', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
    <entry>
      <yt:videoId>AbCdEf12345</yt:videoId>
      <title>Demo &amp; Walkthrough &#39;v1&#39;</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=AbCdEf12345"/>
      <published>2026-12-01T10:00:00+00:00</published>
    </entry>
    <entry>
      <yt:videoId>bad!</yt:videoId>
      <title>Should be skipped</title>
      <published>2026-12-02T10:00:00+00:00</published>
    </entry>
    <entry>
      <yt:videoId>ZyXwVu98765</yt:videoId>
      <title>Unsafe Link Entry</title>
      <link rel="alternate" href="javascript:alert(1)"/>
      <published>not-a-date</published>
    </entry>
  </feed>`;

  const entries = parseYouTubeAtomFeed(xml);
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[0], {
    id: 'AbCdEf12345',
    title: "Demo & Walkthrough 'v1'",
    published: '2026-12-01T10:00:00.000Z',
    url: 'https://www.youtube.com/watch?v=AbCdEf12345',
    thumbnail: null,
  });
  assert.equal(entries[1].id, 'ZyXwVu98765');
  assert.equal(entries[1].url, 'https://www.youtube.com/watch?v=ZyXwVu98765');
  assert.equal(entries[1].published, null);
});
