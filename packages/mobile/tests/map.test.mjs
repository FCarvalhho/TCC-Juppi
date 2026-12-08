import assert from 'node:assert/strict';
import test from 'node:test';
import { mapViewport } from '../src/features/catalog/lib/mapViewport.ts';
import { openStreetMapEmbedUrl } from '../src/features/catalog/lib/mapUrls.ts';

test('prévia externa usa região aproximada e desenha a posição exata localmente', () => {
  const venue = { latitude: -16.64765, longitude: -49.33762 };
  const first = { latitude: -16.6511234, longitude: -49.3412345 };
  const nearby = { latitude: -16.6522222, longitude: -49.3422222 };
  const viewport = mapViewport(venue, first, 360, 250);
  const nearbyViewport = mapViewport(venue, nearby, 360, 250);
  const url = openStreetMapEmbedUrl(viewport.bounds);

  assert.deepEqual(viewport.bounds, nearbyViewport.bounds);
  assert.notDeepEqual(viewport.userPoint, nearbyViewport.userPoint);
  assert.equal(url.includes('marker='), false);
  assert.equal(url.includes(String(first.latitude)), false);
  assert.equal(url.includes(String(first.longitude)), false);
});
