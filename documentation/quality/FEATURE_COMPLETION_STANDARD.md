# EducareUs — Feature Completion & Zero-Assumption Testing Standard

Every EducareUs module must satisfy this standard before it is marked complete.

## 1. Zero-Assumption Policy
Never assume a feature works merely because:
- The backend API returns `200 OK`
- The frontend page renders
- Unit tests or production builds pass
- The browser has 0 console errors

Every control, filter, dropdown, form, and navigation link must be physically tested in the live browser and verified against its expected database/API outcome.

## 2. Mandatory Verification Layers
1. **Database Verification**: Confirm schema, migrations, and actual persisted records.
2. **Backend API Verification**: Verify DTO validation, RBAC (`401`/`403`), visibility rules (`PUBLISHED`/`VERIFIED` only on public endpoints), and `404` on nonexistent/draft slugs.
3. **Admin Browser Testing**: Test create, edit, verify, publish, unpublish, and archive workflows in `/admin/*`.
4. **Public & Student Browser Testing**: Test search, every individual filter, combined filters, sorting, pagination, URL sync, and mobile filter drawers.
5. **Admin-to-User Synchronisation**: Confirm drafts are hidden publicly, published records appear, updates propagate, and unpublished records disappear.
6. **Responsive Interaction Testing**: Verify `1440x900` (desktop) and `390x844` (mobile) with zero horizontal overflow.
7. **Automated Regression Tests**: Add unit/E2E tests for every new service method and bug fix; run against `educareus_test` only.
8. **Production Build & Runtime**: Run `npm run lint`, `npm test`, `npm run test:e2e`, and `npm run build` on both `backend` and `frontend`.
