import type { createLiveClient } from '../live/client';
import type { AtletaDetalhadoResponse, ProprietarioDetalhadoResponse } from '../live/contracts';
import { validateForm } from '../live/validation';

export type ProfileKind = 'athlete' | 'owner';
export type EditableProfile = {
  kind: ProfileKind; name: string; email: string; document: string;
  birthDate: string; tradeName: string; phone: string; version: number; hasPhoto: boolean;
};
export function validatePhoto(type: string, size: number) {
  if (!['image/jpeg', 'image/png'].includes(type)) throw new Error('Escolha uma foto JPG ou PNG.');
  if (!Number.isFinite(size) || size <= 0 || size > 2 * 1024 * 1024) throw new Error('A foto deve ter até 2 MB e não pode estar vazia.');
}
export function createProfileService(api: ReturnType<typeof createLiveClient>) {
  return {
    async load(kind: ProfileKind): Promise<EditableProfile> {
      const session = await api.session();
      if (kind === 'athlete') {
        const p = await api.call<AtletaDetalhadoResponse>('consultarAtleta');
        return { kind, name: p.nomeCompleto ?? '', email: session.email ?? '', document: p.cpf ?? '', birthDate: p.dataNascimento ?? '', tradeName: '', phone: '', version: p.versao ?? 0, hasPhoto: !!p.fotoUrl };
      }
      const p = await api.call<ProprietarioDetalhadoResponse>('consultarProprietario');
      return { kind, name: p.razaoSocial ?? '', email: session.email ?? '', document: p.numeroDocumento ?? '', birthDate: '', tradeName: p.nomeFantasia ?? '', phone: p.telefone ?? '', version: p.versao ?? 0, hasPhoto: false };
    },
    async save(p: EditableProfile) {
      const athlete = p.kind === 'athlete';
      const body = athlete ? { nomeCompleto: p.name.trim(), versao: p.version } : { razaoSocial: p.name.trim(), nomeFantasia: p.tradeName.trim(), telefone: p.phone.trim(), versao: p.version };
      const errors = validateForm(athlete ? 'AtualizarAtletaRequest' : 'AtualizarProprietarioRequest', body);
      if (errors.length) throw new Error(errors.map(e => e.mensagem).join('\n'));
      const updated = await api.call<AtletaDetalhadoResponse | ProprietarioDetalhadoResponse>(athlete ? 'atualizarAtleta' : 'atualizarProprietario', { body });
      return { ...p, name: p.name.trim(), version: updated.versao! };
    },
    async upload(form: FormData, version: number) {
      return api.call<AtletaDetalhadoResponse>('foto_1', { body: form, query: { versao: version } });
    },
    async removePhoto(version: number) {
      return api.call<AtletaDetalhadoResponse>('removerFoto', { query: { versao: version } });
    },
    photo: () => api.photo(),
  };
}
