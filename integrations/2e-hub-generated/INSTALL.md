# Install one independent business hub

## Default: 2e Studio-managed

The client only needs to use the shared Google Sheet. 2e Studio performs all technical steps below using its existing Google account. No paid subscription is introduced; Apps Script, mail and hosting free-tier quotas still apply across the account.

1. Copy a profile for each new client and assign a unique `key`. Generate a package:
   `node scripts/build-client.cjs --profile chaotically-enchanted --out dist/chaotically-enchanted`
   Managed is the default; client-specific contacts/IDs/secrets do not belong in the profile or public website files.
2. In the 2e Google account, create a **new standalone** project at `script.google.com`. Do NOT use the Sheet’s Extensions → Apps Script: bound scripts inherit Sheet editors. Keep the project private, outside shared client folders. One project, Sheet, deployment and unique secret per client; no shared multi-client backend.
3. Copy generated `apps-script/Code.gs` and `appsscript.json` into that project. In private Script Properties set `OWNER_EMAIL` to the approved business notification recipient and `CLIENT_EDITOR_EMAILS` to the client's approved Google email(s), comma-separated. 2e configures these; clients do not. Empty editor list is allowed for an isolated test installation.
4. Run `setupManagedHub` as 2e Studio and authorize. It verifies private standalone ownership, creates one dedicated Sheet, generates a private secret, installs enabled tabs/native formulas/protections and an owner-run event-ID trigger, disables editor resharing, then grants clients Sheet editor access. It saves `SHEET_ID`, `BACKEND_OWNER_EMAIL`, `HUB_TENANT_KEY`, `SHARED_SECRET` in this project's private properties. A rerun resumes the same Sheet, does not rotate the secret, preserves records, and avoids duplicate triggers. It refuses a different tenant or unmarked existing Sheet. It never modifies another project's files or deployments.
5. 2e deploys a Web app → Execute as the 2e account → Anyone (the server gateway requires its secret). Google authorization/deployment approvals remain deliberate operator steps. If organization policy blocks this, stop rather than weakening it. Use a new deployment only for a new client; update the same client's existing deployment version for maintenance.
6. 2e copies `api/hub.js` and `server/proxy.cjs` into the client's Vercel website and sets **private server** variables `HUB_SCRIPT_URL` (this client's `/exec` URL) and `HUB_SCRIPT_SECRET` (this project's secret). Never put these in the Sheet, public profile, browser code, source control or client-facing notes. Adapt an existing framework boundary instead of overwriting an existing route. Static-only hosting cannot hold a secret.
7. Cloudflare alternative: bundle `cloudflare/worker.mjs` with `server/proxy.cjs`, bind static files as `ASSETS`, set per-client Worker secrets, and route `/api/hub` there. Pages requires its own Functions wrapper calling `handleHub`; a Vercel handler cannot be copied unchanged. No domain migration is performed here.
8. Copy `website/` into the existing site. Import `mountInquiryForm` from `hub-forms.mjs`, load `hub-profile.json`, then call `mountInquiryForm(document.querySelector('#inquiry'), profile)`. Include the scoped CSS. Use `mountTestimonialForm` separately if enabled. Both require an empty container; no additional website/dashboard application is generated. Existing UI can use `readEvents()`, `readTestimonials()` and optional `reserveSpot()`.
9. Complete the connected acceptance tests below as 2e Studio before publishing through the client's established GitHub workflow. Do not point test deployments at production Sheets. The client tests their everyday business workflow, not infrastructure setup.

### Access and maintenance

- Clients can edit event details/publication, inquiry statuses, reservation statuses (if enabled), and testimonial moderation/public wording. Headers, IDs, submission data, notification logs, dashboard formulas and read-only queues are protected for the backend owner only. New rows outside the configured editable area remain locked until 2e reruns installation to extend editable ranges.
- Protections prevent accidental edits; they do not conceal customer records from authorized Sheet editors. They may read/copy data. Do not share unrelated clients' Sheets, parent folders, scripts, source repositories or hosting projects. Sheet editors cannot access a private standalone backend merely by editing the Sheet.
- 2e retains technical ownership under this service model. Client data stays isolated in their dedicated Sheet. In the Google Share dialog confirm Restricted access, approved editors only, and resharing disabled. Never share the backend project. Do not install privileged bound scripts in a client-editable Sheet.
- Maintenance: change source/profile, test, generate the same client's package, update only their private script and deployment version, then their website. Keep a private per-client inventory of account, Sheet ID, script ID, deployment ID, hosting project and test date; store secrets only in the appropriate private secret stores. Never add inventory/credentials to the shared toolkit.
- Email sends from the deploying 2e account to `OWNER_EMAIL` (the approved client recipient), not from the client's mailbox. Mail delivery/quota issues appear in Notifications; no paid notification service is required. All managed clients share 2e's Google account quotas, despite separate deployments. Monitor capacity before adding clients; free does not mean unlimited.

## Optional client-owned model

Generate with `--model client-owned` into a different staging folder. The client owns a separate private standalone script and Sheet; 2e may guide setup. The owning account sets `OWNER_EMAIL` and optional `CLIENT_EDITOR_EMAILS`, then runs `setupClientOwnedHub`. The same provisioning/privacy/protection checks apply. Never put secret-bearing code in a client-editable bound script. See `HANDOVER.md` to transition an existing managed installation; changing a profile flag alone does not transfer ownership or move a deployment.

## Business editor workflow

- Events: fill title, date (`YYYY-MM-DD`), time (`HH:mm`, 24-hour), venue, description and optional HTTPS URL. Editing a title generates an ID; don't change IDs after publishing. Status `draft` is private; `published` appears on/after today's date in the configured timezone; `cancelled` is hidden. Availability is date-based (today's earlier events remain listed until tomorrow). Capacity must be a positive integer when reservations are enabled.
- Inquiries: private contact information and configured custom answers (`details` JSON) are saved with `new` status. Update status in the Inquiries tab; Open Requests is a protected read-only view. Customize form definitions in the profile, regenerate, and update script and website together. Adding custom questions does not require new Sheet columns.
- Testimonials: submissions are `pending`; set `approved` only after reviewing consent and the curated `publicName` / `publicText`. Only those approved public fields and rating are readable by the site. Rejected or pending submissions remain private. Do not publish confidential information in public fields.
- Reservations (optional): script lock rechecks capacity before saving `confirmed`. The business editor changes status to `cancelled` to release a place. Customer cancellation automation, waitlists and payments are not included. Do not pre-fill status in otherwise blank rows; appends go after the last populated row.
- Notifications: owner email is sent after saving. `sent`, `failed` and `attempted` delivery states are retained separately. A mail failure never removes a submission; review ambiguous attempts before retrying manually. There is no automatic resend that could duplicate mail. Quotas and recipient permission depend on the client's Google account.
- Start Here: native `FILTER`, `SORT`, `COUNTIF(S)`, `MAP`, `LET` and `SPARKLINE` formulas update on Sheet changes. Confirmed reservations join on event ID; cancelled records don't occupy capacity. Set spreadsheet recalculation to “On change and every hour” if date rollover must update without editing/opening. Detailed open queues are native tabs. Instructions remain accessible in their retained original tab.
- Run installer again only for the same schema. It preserves records, existing IDs and installed dashboard edits, reapplies system-column protection, and avoids duplicate edit triggers. It does not migrate older client schemas or automatically rebuild dashboards when feature flags change. Back up and review a deliberate migration first. Formula/system protection restricts collaborators; it does not prevent owner mistakes.

## Connected acceptance test (before client launch)

Use a client-approved test recipient and test rows clearly marked for deletion; prefer an isolated owner-created test Sheet/script. No new production records are created by the local unit tests.

- Publish a future event; confirm draft/cancelled events and all private fields are absent from GET `/api/hub?action=events`.
- Submit each form mode, including phone/text preference and invalid inputs. Confirm exact saved details, new status, owner notification, and Notifications delivery state. Repeat unchanged submission with the same key: one record/email only.
- Approve one consented test testimonial: only curated public content is returned. Pending/rejected entries and all emails remain private. Check keyboard use, field labels and mobile layout in the actual client site.
- If reservations enabled: capacity 1, two concurrent distinct attempts → only one confirmed; cancel it → availability returns. Verify dashboard totals, percentages and SPARKLINE rendering in real Google Sheets.
- Wrong/missing server secret must refuse access. Unknown actions cannot read private tabs or change statuses. Honeypot, invalid fields and repeated email/global rate limits reject submissions without records.
- Check notification failure preserves submissions. Review actual account quotas and Apps Script/hosting permissions; localhost needs the server route, not a file-only preview. Test website and script updates together before publishing through the site's established GitHub workflow.

Local tests verify code and formula generation, **not** Google authorization, real mail delivery, native formula calculation or hosting deployment. Those require the connected acceptance test above. No live migration/deployment is performed by package generation.

## Google platform references

- [Standalone projects](https://developers.google.com/apps-script/guides/standalone) and [bound-script editor inheritance](https://developers.google.com/apps-script/guides/bound).
- [Drive sharing controls](https://developers.google.com/apps-script/reference/drive/file), [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas), and [web app deployment](https://developers.google.com/apps-script/guides/web).
