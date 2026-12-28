import { FormControl, FormGroup, Validators } from '@angular/forms';

export type LocationGroup = FormGroup<{
  latitude: FormControl<number | null>;
  longitude: FormControl<number | null>;
  label: FormControl<string | null>;
}>;

export function createLocationGroup(
  initial?: { latitude: number; longitude: number; label: string | null },
): LocationGroup {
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
    label: new FormControl<string | null>(initial?.label ?? null),
  });
}
