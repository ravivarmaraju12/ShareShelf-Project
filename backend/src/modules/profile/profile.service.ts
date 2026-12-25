import type { Coordinates } from '../../common/coordinates';
import { NotFound } from '../../common/errors';
import { usersRepository } from '../users/users.repository';
import type { ProfileDetails } from './profile.schema';

async function get(id: number) {
  const profile = await usersRepository.findProfile(id);
  if (!profile) throw NotFound('User not found');
  return profile;
}

export const profileService = {
  get,

  async updateDetails(id: number, details: ProfileDetails) {
    await usersRepository.updateDetails(id, details);
    const { location: _location, ...profile } = await get(id);
    return profile;
  },

  async updateLocation(id: number, { lat, lng }: Coordinates) {
    await usersRepository.updateLocation(id, lat, lng);
    return get(id);
  },
};
