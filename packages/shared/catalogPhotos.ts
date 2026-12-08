// Rotas de fotos do catálogo introduzidas pela V15 do backend.
type PhotoRoute = { path: string; method: string; id: string; public: boolean; parameters: { name: string; in: string; required: boolean; schema: { type: string; format?: string } }[]; multipart: boolean; deprecated: boolean };
const resource = (kind: 'arenas' | 'quadras', parameter: 'arena' | 'quadra', managed: boolean, method: 'GET' | 'PUT' | 'DELETE', id: string): PhotoRoute => ({
  path: `/${managed ? 'gestao' : 'catalogo'}/${kind}/{${parameter}}/foto`, method, id, public: !managed,
  parameters: [{ name: parameter, in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
  multipart: method === 'PUT', deprecated: false,
});
export const catalogPhotoRoutes: PhotoRoute[] = [
  resource('arenas', 'arena', false, 'GET', 'catalogPhotoArenaPublic'),
  resource('quadras', 'quadra', false, 'GET', 'catalogPhotoCourtPublic'),
  resource('arenas', 'arena', true, 'GET', 'catalogPhotoArenaPrivate'),
  resource('quadras', 'quadra', true, 'GET', 'catalogPhotoCourtPrivate'),
  resource('arenas', 'arena', true, 'PUT', 'catalogPhotoArenaUpload'),
  resource('quadras', 'quadra', true, 'PUT', 'catalogPhotoCourtUpload'),
  resource('arenas', 'arena', true, 'DELETE', 'catalogPhotoArenaRemove'),
  resource('quadras', 'quadra', true, 'DELETE', 'catalogPhotoCourtRemove'),
];
