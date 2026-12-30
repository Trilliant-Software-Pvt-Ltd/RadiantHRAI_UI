# Backend Contract Register

This document records only contract evidence found in the repository. It does not claim backend verification unless Swagger, backend source, or gateway behavior confirms the route.

## Development Gateway

- Gateway reference: `https://aiapi.radianthr.in/api`
- Verification source: user confirmation that the public gateway exposes `POST /api/auth/login` with the same request and response format as the direct service.
- Status: Gateway login route and format confirmed by the user; a live credentialed login has not been tested.

## Browser sessions

Verified against the local backend `Auth/Controller/LoginController.cs`, `Gateway/Program.cs` and `Gateway/appsettings.json`; deployment has not been verified. Use credentialed requests with `X-Radiant-Session: 1` and the configured HTTPS UI origin.

- `POST /api/auth/login` and `POST /api/auth/microsoft` set an opaque, host-only `__Secure-RadiantSession` cookie (`HttpOnly; Secure; SameSite=Strict; Path=/api/auth`) after successful authentication.
- `GET /api/auth/session` returns `200` with `Status`, the original `Token`, and `User` (`EmployeeID`, `EmployeeName`), or `401` without a valid session. The Auth process caches the session only until the JWT expires (currently eight hours). No renewal occurs. Restarts or eviction require sign-in; multiple instances need session affinity or a shared session store.
- `POST /api/auth/logout` returns `204`, removes the cached session and expires the cookie. Already issued bearer tokens are not revoked. Visiting `/login` does not sign out.

## Username and Password Login

Backend Swagger at `http://192.168.3.2:8183/swagger/v1/swagger.json` describes:

- Method and service route: `POST /api/Login/login`
- Request DTO: `LoginDTO`, with nullable string properties `ClientId`, `Id`, `Pass`, and `SourceID`
- Response: Swagger lists HTTP 200 without a response schema. A user-provided successful response contains `Status`, `Token`, and `User` with `EmployeeID` and `EmployeeName`.
- Security: Swagger declares a global Bearer requirement; the login operation does not override it.
- Status: The direct service route and a successful response have been confirmed. Error and MFA contracts remain unverified.
- The UI uses gateway route `POST /api/auth/login` with the same request and response format, as confirmed by the user.
- Username/password login derives `ClientId` from the browser's single organization subdomain under `radianthr.in` (for example, `aidev.radianthr.in` sends `"aidev"`), as requested by the user. Localhost and loopback addresses use `"ai"`; other unsupported hostnames block login before sending credentials. The backend must still validate the client and credentials.
- Login uses the temporary `SourceID: "1"` requested by the user. Login must be explicitly enabled with `VITE_LOGIN_ENABLED=true` and a configured `VITE_API_BASE_URL` ending in `/api`.
- The provided development service uses HTTP. Credentials and tokens sent to it are unencrypted; use HTTPS outside the explicitly approved development network.

Evidence found in the existing UI reference:

- Method: POST
- Gateway route: `/auth/login`
- Payload fields observed: `clientId`, `id`, `pass`, `sourceID`
- Auth requirement: public
- Source: tracked existing `src/auth/services/loginApi.js`
- Status: Historical reference only; the user confirmed the gateway uses the direct-service request and response format described above.

The historical reference's payload casing has not been independently verified.

The Mobile option changes the login form only. Mobile sign-in does not send a request because
its backend contract has not been verified. Company SSO selects the existing username/password
form; it does not initiate a separate SSO flow.

## Password Recovery

The direct-service Swagger documents `POST /api/ForgotPassword/forgotpassword`,
`POST /api/ForgotPassword/generateandsendotp`, `POST /api/ForgotPassword/verify-otp`, and
`POST /api/ForgotPassword/reset-password`. It does not document their response bodies.
The gateway routes, successful response formats, sequence, and expiry or lockout rules remain
unverified. The password recovery screens are UI previews only; they do not call these endpoints,
send emails, or verify codes.

## Authenticator UI Preview

Sign in uses the verified gateway username/password contract. A separate "Preview 2FA" button
opens the UI-only authenticator screen for a work email, user name, or login ID. The six-digit code
represents a Google Authenticator or Microsoft Authenticator code, not email verification or
password recovery. This preview makes no login or verification requests, clears the password
before opening the code screen, and never creates an authenticated session or grants workspace
access. Any six digits can demonstrate the UI, but are not accepted as authentication.
Required 2FA needs verified backend challenge and verification contracts.

After a successful gateway login, an additional cosmetic 2FA demo shows sample code `123456`
and a "Continue to workspace" button. Authentication is complete before this step; it is not an
MFA challenge or a security gate. No verification endpoint is called and no authentication or MFA
guard is changed. The sample code only illustrates the future UI flow.

## Microsoft SSO Redemption

Evidence found in the existing UI reference:

- Method: POST
- Gateway route: `/auth/microsoft`
- Payload field observed: `clientId`
- Header observed: `Authorization: Bearer <Microsoft access token>`
- Source: tracked existing `src/auth/services/microsoftLoginApi.js`
- Status: Reference evidence only; exact gateway route and redemption response require backend verification.

The Microsoft access token is distinct from the RadiantHRAI session token.

## Roles

The user supplied `GET /api/authorization/Menu/GetAllRole`, returning role IDs, names,
descriptions, employee counts, `IsDeactivated`, and `RDHR0000LIVPermission`. Both active and
inactive records are displayed; list status reflects `IsDeactivated`.

The user confirmed `POST /api/authorization/Role/CreateRole` with `CreatedByUser` and `SourceID`
from the session, `RDHR0000LIVName`, `RDHR0000LIVDescription`, and `RDHR0000LIVPermission` from
the create toggle. The user plans to add the permission field to the backend request contract.
The request does not send `IsDeactivated`. Success is
`{ "Message": "Record created successfully", "Icon": "success" }`.

The user confirmed `PATCH /api/authorization/Role/UpdateRole/{RoleID}` with numeric `RoleId` and
`Dto` containing the same session audit, name, description, and permission fields as create.
The user confirmed `PATCH /api/authorization/Role/DeleteRole/{RoleID}` with no body. The supplied
update success response is `{ "Message": "Record created successfully", "Icon": "success" }`;
delete returns `{ "Message": "Record deleted successfully", "Icon": "success" }`. The list is
refreshed after confirmed create, update, and delete operations.

The user supplied `GET /api/authorization/UserAssigment/GetUsers/{RoleID}`, returning
`EmployeeId`, `EmployeeName`, `RoleName`, and `IsAssigned` (0 or 1) per employee. The user confirmed
`PATCH /api/authorization/UserAssigment/AssignEmployees/{RoleID}` with
`{ "RoleID": 1, "EmployeeIDs": [1, 2] }`, sending every checked employee ID; an empty array is
allowed. Success is `{ "Message": "...", "Icon": "success" }`; the message is shown in a toast and
the employee and role lists are refreshed.

The user confirmed `PATCH /api/authorization/UserAssigment/UpdatePermissions/{RoleID}` with
`{ "RoleID": 1, "Permission": true }`. Owner maps to true and Read and Write maps to false; the
selected role's `RDHR0000LIVPermission` supplies the initial selection. The supplied success
response is `{ "Message": "Role permission updated successfully.", "Icon": "success" }`; its
message is shown in a toast and the role list is refreshed.

## Side navigation

The user supplied a login response whose `User` includes numeric `RoleID` and
`Menus: [{ "ID": 1, "MenuName": "Core Setting", "Icon": null }]`, and confirmed that Microsoft
sign-in returns the same shape. Only the returned menus are shown.

Submenus come from `GET /api/authorization/Menu/GetMenuByID/{ModuleID}?RoleId={RoleID}`, using the
menu `ID` and the login `RoleID`. The first menu is the default. The UI lists records with
`FormType: "Form"` and `IsAssigned: true`, ordered by `ScreenSequence`, labelled by `ScreenTitle`.

The user confirmed the backend will change `ScreenName` to match app routes, for example
`/core-settings/setup` or `/authorization/roles`. The current
`/admin/feature/<section>/pages/<screen>` form is also accepted: `screenRoutes.js` maps it to
`/<section>/<screen>`, ignoring case, hyphens and plurals, with aliases for `setup-overview`,
`organization-profile` and `role-access`. Screens with no app page are shown disabled. Saving
Module Access reloads the submenus.

`/auth/session` is not documented to return `RoleID` or `Menus`, so, as approved by the user, these
two values are cached in `sessionStorage` (never tokens) and cleared on sign-out. Menu visibility is
not an authorization control; the backend must enforce access.

## Role module access

The user supplied `GET /api/authorization/Menu/GetAllModules/{RoleID}`. Each record contains
numeric `ModuleId`, `name`, and `AuthScreens` as total screens/assigned screens. The user supplied
`GET /api/authorization/Menu/GetMenuByID/{ModuleID}?RoleId={RoleID}`. Records include numeric
`ScreenID`, `ScreenTitle`, `FormType` (`Menu` or `Form` in the example), and boolean `IsAssigned`.

The user confirmed `PATCH /api/authorization/Menu/UpdateFormAccess` with
`{ "ModuleID": 1, "Dto": { "RDHR0000LIVID": 1, "ScreenIDs": [1, 2] } }`, sending the selected
checkbox screen IDs for the selected module and role. The supplied success response is
`{ "Message": "Record save successfully", "Icon": "success" }`. Another supplied success response
is `{ "Message": "Module permissions updated successfully.", "Icon": "success", "Status": 200 }`;
the API's message is shown to the user. The user requested removing the module and group toggles.

## Grade List

The user confirmed `GET /api/core-settings/Grade/GetAllGrade` returning an array with
`RDHR0000XVIIID_Encrypted`, `RDHR0000XVIIName`, `RDHR0000XVIIDescription`, and nullable
`IsDeactivated`. The user supplied `DesignationCount` as a numeric string for each grade; the
Grade page displays that count, or marks it unavailable if absent or null.
The user confirmed JSON `POST /api/core-settings/Grade/CreateGrade` for both create and update.
The request sends `RDHR0000XVIIID_Encrypted` as null for create or the selected list ID for
update, `RDHR0000XVIIName`, `RDHR0000XVIIDescription`, `IsDeactivated: false`, session
`CreatedByUser` and `SourceID`, and the current UTC `CreatedDate`. Success is
`{ "Message": "Record created successfully", "Icon": "success" }`. Edit populates from the
selected list row. The user confirmed
`PATCH /api/core-settings/Grade/DeleteGrade/{EncryptedId}` and success response
`{ "Message": "Record deleted successfully", "Icon": "success" }`. Deletion is available
regardless of designation count, with confirmation and a list refresh after success. The Grade page
displays the returned `Message` after confirmed saves, updates, and deletions. The user supplied a
400 save response `{ "Message": "This grade name is already registered", "Icon": "error" }`;
its message is shown in an error toast. The existing
Designation-page grade preview remains separate and is not server-backed.

## Designations

The user confirmed `POST /api/payroll/Dropdown/GetDropdowns` with JSON
`{ "Names": ["Department"] }` or `{ "Names": ["Grade"] }`. Successful responses contain
`Success: true` and a `Data` object whose requested array contains numeric `Id` and string `Name`.
The Designations page loads these options on entry for both the main form and Add panel. The Add
form uses the selected numeric IDs for `RDHR0000XIID` and `RDHR0000XVIIID`.

Admin forms can reuse `useDropdown('Department')` or `useDropdown('Grade')` from
`src/admin/feature/common/hooks/useDropdown.js`. The hook returns a TanStack Query result whose
`data` contains `{ value, label }` options. Use `dropdownQueryKey(name)` from the same module
when invalidating a dropdown after its underlying data changes. Other names and response shapes
must be verified before use.

The user supplied `AllEmployee` for the same endpoint: `Data.AllEmployee` contains numeric `Id`
and nullable string `Name` values. Sub-entity and Cell forms show the name and ID (or the ID alone
when the name is null). A selected ID is sent as `HEAD_RDHR0000XIVID`; clearing the selection
sends null, as confirmed by the user. An existing assignment is retained if left unchanged.

The user confirmed JSON `POST /api/core-settings/Designation/CreateDesignation`, with a null
`RDHR0000XIIID_Encrypted` for create. The form sends the session audit fields and current UTC
date, `IsDeactivated: false`, the designation name, code, salary range, responsibilities, selected
department and grade, and eligibility values. `RecruitmentApplicable` reflects the eligibility
toggle; when it is off all fields inside the eligibility section are null. Blank optional
eligibility numbers are null when it is on. Success is
`{ "Message": "Record created successfully", "Icon": "success" }`.

The user supplied `GET /api/core-settings/Designation/GetAllDesignation`, returning an array of
designation records. The list groups records by numeric `RDHR0000XVIIID` using
`RDHR0000XVIIName` as the grade label; null grade IDs appear under Unassigned. Records are selected
and deleted using `RDHR0000XIIID_Encrypted`. The user confirmed that the same CreateDesignation
endpoint updates a record when its encrypted ID is supplied. The form loads the selected list row,
preserves its deactivation state and retains existing eligibility fields when eligibility is
already disabled.

The user supplied `PATCH /api/core-settings/Designation/DeleteDesignation/{EncryptedId}` with
success response `{ "Message": "Record deleted successfully", "Icon": "success" }`. Delete is
confirmed before the request and the list is refreshed after a confirmed save or deletion. GET and
PATCH methods were verified using non-destructive OPTIONS requests. The page displays the returned
`Message` for confirmed saves and deletions. The user supplied a 400 save response
`{ "Message": "This Designation name is already registered", "Icon": "error" }`; its message is
shown only in an error toast.

## Department List

The user confirmed `GET /api/core-settings/Department/GetAllDepartment`, returning an array with
`RDHR0000XIID_Encrypted`, `RDHR0000XIName`, nullable `DepartmentCode`, `CostCenter` and
`HeadOfDepartment` (employee ID), and nullable `IsDeactivated`. The department search list uses this
unfiltered endpoint; no organization parameter is verified. Sub-department counts, employee
names are not supplied by this contract.

The user supplied `GET /api/core-settings/Department/GetDepartmentByID/{EncryptedId}` for the
selected department. Its response contains `RDHR0000XIID` as a numeric string,
`RDHR0000XIID_Encrypted`, department fields, and a `SubDepartments` array with encrypted IDs,
names and numeric `RDHR0000XIId` parent IDs. No department is selected initially; its Edit icon
loads details for editing, while its Add sub-department icon loads the sub-department panel.
Clicking a department name does not select it. The detail's numeric ID is used for
sub-department creation and update. Department details are refreshed after a confirmed department
update or sub-department save.

The user confirmed JSON `POST /api/core-settings/Department/CreateDepartment` for create and
update. Updates include `RDHR0000XIID_Encrypted` from the list; creates omit it. Both send
`RDHR0000XIName`, `DepartmentCode`, `CostCenter`, nullable numeric `HeadOfDepartment`,
`CreatedByUser` and `SourceID` from the current session. `IsDeactivated` is false for creates,
preserved when known for updates, and omitted for updates when the list returns null, as confirmed
by the user. Following a user-provided successful payload,
`RDHR0000IIID` is temporarily omitted. The user confirmed sending the current UTC date/time
as `CreatedDate` for both create and update, matching the working Swagger request shape.
Parent department remains omitted.
Success is `{ "Message": "Record created successfully", "Icon": "success" }`.
The temporary entity dropdown uses `GET /api/core-settings/Entity/GetAllEntity`, with numeric
`RDHR0000IIID` as its value and `RDHR0000IIName` as its label. The supplied department list sample
does not include the saved entity selection. The dropdown remains visible but is optional,
is not sent on save, and its loading or failure does not block department saves.

The user supplied `/api/core-settings/Department/DeleteDepartment/{EncryptedId}`; the endpoint
reports `PATCH` in its `Allow` header. The user confirmed success is
`{ "Message": "Record deleted successfully", "Icon": "success" }`. The page confirms deletion
before sending the selected row's encrypted ID and refreshes the list after a confirmed response.
The page shows the returned `Message` in success toasts. The user confirmed that 400 save
responses use the Grade-style `Message` and `Icon` fields; their message is shown in an error toast.

## Sub-department Create and Update

The user confirmed JSON `POST /api/core-settings/SubDepartment/CreateSubDepartment`.
Add sends `IsDeactivated: false`, current session `CreatedByUser` and `SourceID`, current UTC
`CreatedDate`, `RDHR0000XVName`, and the selected department's numeric `RDHR0000XIId`.
The user confirmed that `Department/GetAllDepartment` supplies `RDHR0000XIId`; it is kept
separate from `RDHR0000XIID_Encrypted`. The selected detail response now supplies the numeric
ID used by Add. Missing or invalid detail IDs block Add explicitly.
Selecting a department stores only these two IDs in tenant/user/session-scoped local storage;
Add also stores the current selection, including when the first department is selected by default.
The current detail response remains authoritative for the parent ID. Storage is not used to
substitute stale IDs from another selection.
Success is `{ "Message": "Record created successfully", "Icon": "success" }`.

Head and Status are removed from the sub-department panel. People defaults to 0 and is not
sent to the API. The panel displays the selected department's `SubDepartments` from its detail
response and refreshes it after a successful add or update.

The user also verified `GET /api/core-settings/SubDepartment/GetSubDepartmentByID/{EncryptedId}`
with response fields `RDHR0000XVID`, `RDHR0000XVID_Encrypted`, `IsDeactivated`, `CreatedByUser`,
`CreatedDate`, `SourceID`, `RDHR0000XVName`, and numeric `RDHR0000XIId`.
Editing fetches these details using the selected row's encrypted ID and verifies its parent ID.
Updates use `RDHR0000XVID_Encrypted` in the same POST endpoint, omitted on create. Updates
preserve the fetched `IsDeactivated` value when boolean and omit it when null.
The page shows the returned `Message` in success toasts. The user confirmed that 400 save
responses use the Grade-style `Message` and `Icon` fields; their message is shown only in a toast.

## Entity Structure Deletion

The user supplied `/api/core-settings/Entity/DeleteEntity/{EncryptedId}`,
`/api/core-settings/SubEntity/DeleteSubEntity/{EncryptedId}`, and
`/api/core-settings/Cell/DeleteCell/{EncryptedId}`. Each endpoint reports `PATCH` in its
`Allow` header. The user confirmed that each returns
`{ "Message": "Record deleted successfully", "Icon": "success" }` on success.

## Organization Reference

The user confirmed `GET /api/core-settings/SetupOverview/GetOrganizationStructure/{EncryptedId}`
for the selected organization's encrypted ID. Both Setup Overview and Entity Search Units use
this organization-scoped route.

The user supplied the response for
`GET /api/core-settings/Organization/GetOrganizationByID/{EncryptedId}` and confirmed that
`POST /api/core-settings/Organization/CreateOrganization` updates an organization when the
multipart body includes `RDHR0000IID_Encrypted`. Omitted fields, including logo and stamp files,
are preserved on update. Successful creates and updates return `Icon: "success"`. The user
confirmed that non-null logo and stamp values in the read response are base64-encoded images.
The user requested sending all supported profile form fields on both create and update, including
an empty `EstablishedDate` when blank. Existing logo and stamp files are omitted unless replaced;
the form's Legal name has no supported request field.
Organization profile navigation opens the selected organization's edit view. Switching the
organization while on the profile immediately discards unsaved profile changes and loads the newly
selected encrypted ID; the Add organization flow retains its separate creation entry.

Evidence found in the existing UI reference:

- List: `GET /Organization/GetAllOrganization`
- Dropdown: `GET /Organization/GetOrganisationList`
- Create: `POST /Organization/CreateOrganization`
- Update: `PATCH /Organization/UpdateOrganization/{encryptedId}`
- Delete: `PATCH /Organization/DeleteOrganization/{encryptedId}`
- Source: tracked existing organization services and mappers
- Status: Reference evidence only; verify against controller/DTO/Swagger before integration.

The reference feature is intentionally blocked because no Swagger or backend repository is available in this workspace.

The organization setup screens are a session-only preview. Creating an organization, determining
whether setup is needed at login, and restoring setup progress require verified backend contracts.
The current UI uses the existing organization dropdown list to choose between the setup overview
and first-time setup. An empty list is treated as first-time setup; loading errors are shown with a
retry. This is a UI heuristic, not a verified backend setup-completion status.

After successful GST-based creation, the company profile uses the confirmed values in memory for
the current session. Save changes validates the preview but does not save edits or uploads, and the
screen cannot reload those values after a page refresh. To edit an existing organization, use the
Edit action on Setup Overview.

The Role and Access screen uses local sample data. Its changes are temporary and do not affect
authorization; role management and assignment contracts must be verified before connecting it
to real access.

The grade section and designation list on the Designations page use sample data. Grade changes
there are temporary and do not update the backend. The separate Grade page uses its confirmed APIs,
and the Add designation form uses the confirmed create API described above.

## Screen configuration

The user supplied working-project gateway bases and Swagger examples. The UI uses the gateway
routes below; deployment behavior and permission rules have not been independently verified.

- `GET /api/authorization/Menu/GetAllModulesList`: response is an array containing numeric
  `ModuleId` and string `name`.
- `GET /api/screen-config/ScreenConfig/GetAllScreenConfig`: response is an array of screen
  configurations, with `ScreenId`, `ScreenSubId`, `RDHR0000Id`, `ScreenSequence`, `ScreenTitle`,
  `FormType`, `ScreenType`, `ScreenName`, and `IsDeactivated`. A user-provided response includes
  a record with `ScreenId` and `RDHR0000Id` equal to zero; `ScreenSubId` zero denotes root.
- `POST /api/screen-config/ScreenConfig/CreateScreenConfig`: JSON request contains `ScreenId`,
  `ScreenSubId`, `RDHR0000Id`, `ScreenSequence`, `ScreenTitle`, `FormType`, `ScreenType`, `Icon`,
  `IsSideMenu`, `ProjectName`, `ScreenName`, and `IsApp`. The supplied successful response is
  `{ "Message": "Record Saved Successfully", "Icon": "success" }`. Error response schemas were
  not supplied.

The module-list gateway route is based on the user-provided working component and response example.
The screen configuration operations were supplied as direct service Swagger examples; their gateway
prefix comes from the working-project configuration. A live gateway integration has not been tested.
The screen builder proposes one more than the highest returned screen ID, refreshing before create.
Only backend-enforced uniqueness or atomic ID allocation can prevent concurrent creation conflicts.

## Missing Contracts

- MFA challenge and verification models
- Recovery code and authenticator replacement models
- JWT claims and tenant/client resolution
- Tenant header or claim mechanism
- Dynamic menu response
- Screen permission identifiers
- Operation permission identifiers
- SignalR hub and event names
