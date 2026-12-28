import { categoriesRepository } from './categories.repository';

export const categoriesService = {
  list() {
    return categoriesRepository.findAll();
  },
};
