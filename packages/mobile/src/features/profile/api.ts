import { api } from '../live/api';
import { createProfileService } from './profileService';
export const profileService = createProfileService(api);
