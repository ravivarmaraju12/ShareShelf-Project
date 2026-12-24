import { asyncHandler } from '../../common/asyncHandler';
import { parseId } from '../../common/params';
import { itemsService } from './items.service';

export const requireOwnedItem = asyncHandler(async (req, _res, next) => {
  await itemsService.assertOwned(parseId(req.params.id), req.user!.id);
  next();
});

export const listMyItems = asyncHandler(async (req, res) => {
  const items = await itemsService.listMine(req.user!.id);
  res.json({ items });
});

export const getMyItem = asyncHandler(async (req, res) => {
  const item = await itemsService.getMine(parseId(req.params.id), req.user!.id);
  res.json({ item });
});

export const createItem = asyncHandler(async (req, res) => {
  const item = await itemsService.create(req.user!.id, req.body);
  res.status(201).json({ item });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await itemsService.update(parseId(req.params.id), req.user!.id, req.body);
  res.json({ item });
});

export const setItemAvailability = asyncHandler(async (req, res) => {
  const item = await itemsService.setAvailability(
    parseId(req.params.id),
    req.user!.id,
    req.body.availability_status,
  );
  res.json({ item });
});

export const removeItem = asyncHandler(async (req, res) => {
  await itemsService.remove(parseId(req.params.id), req.user!.id);
  res.status(204).send();
});

export const addItemImage = asyncHandler(async (req, res) => {
  const image = await itemsService.addImage(parseId(req.params.id), req.user!.id, req.file);
  res.status(201).json({ image });
});

export const removeItemImage = asyncHandler(async (req, res) => {
  await itemsService.removeImage(
    parseId(req.params.id),
    parseId(req.params.imageId),
    req.user!.id,
  );
  res.status(204).send();
});
