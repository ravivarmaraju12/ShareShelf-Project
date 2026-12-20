# Frontend conventions (Angular)

Read this before creating or editing any component.

## Components
- Every component uses THREE separate files with the same base name:
  - `name.component.ts`   logic only
  - `name.component.html` template (use `templateUrl`, never inline `template`)
  - `name.component.scss` styles (use `styleUrls`, never inline `styles`)
- Standalone components only. No NgModules.
- Skip the `.scss` file only if the component has no styles at all, and then omit `styleUrls`.
- Styles shared by several components of one feature go in a feature-level file, for example `features/auth/auth-form.scss`, and are listed first in `styleUrls`.
- Component styles are scoped. Do not use `::ng-deep` or global selectors unless there is no other way, and explain it in a comment.

## Folder structure
- `src/app/core/`: singletons used app-wide (auth, interceptors, guards, models, utils).
- `src/app/shared/`: reusable components and pipes with no feature logic.
- `src/app/features/<feature>/`: one folder per feature, lazy loaded through routes. Each page component gets its own subfolder.
- `src/app/layout/`: app shell, toolbar.

## Code style
- Use `inject()` for dependencies, not constructor parameters.
- Use signals for component state. Use `@if` and `@for` control flow, not `*ngIf` and `*ngFor`.
- Components never call `HttpClient` directly. They call a service in `core/` or in their feature folder.
- Typed reactive forms with `fb.nonNullable.group(...)`.
- Types for API data live in `core/models/`.
- API address comes from `environment.apiUrl`, never hard-coded in a service.

## Process rules
- Do not add npm packages without asking.
- Do not change code outside the requested scope.
- Never run `git add`, `git commit` or `git push`. The developer does the git steps.
- After every change run `ng build` inside `frontend/` and report the result.
