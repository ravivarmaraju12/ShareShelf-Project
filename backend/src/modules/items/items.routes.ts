import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { uploadItemImage } from '../../middleware/upload';
import { availabilitySchema, itemSchema } from './items.schema';
import {
  addItemImage,
  createItem,
  getMyItem,
  listMyItems,
  removeItem,
  removeItemImage,
  requireOwnedItem,
  setItemAvailability,
  updateItem,
} from './items.controller';

const router = Router();

router.use(authenticate);

router.get('/', listMyItems);
router.post('/', validate(itemSchema), createItem);
router.get('/:id', getMyItem);
router.put('/:id', requireOwnedItem, validate(itemSchema), updateItem);
router.delete('/:id', removeItem);
router.patch('/:id/availability', requireOwnedItem, validate(availabilitySchema), setItemAvailability);
router.post('/:id/images', requireOwnedItem, uploadItemImage, addItemImage);
router.delete('/:id/images/:imageId', requireOwnedItem, removeItemImage);

export default router;
