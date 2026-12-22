import { FormControl, FormGroup, Validators } from '@angular/forms';

export type LocationGroup = FormGroup<{
  latitude: FormControl<number | null>;
  longitude: FormControl<number | null>;
}>;

// Numeric inputs must be able to be empty.
export function createLocationGroup(initial?: { latitude: number; longitude: number }): LocationGroup {
  return new FormGroup({
    latitude: new FormControl<number | null>(initial?.latitude ?? null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: new FormControl<number | null>(initial?.longitude ?? null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
  });
}
