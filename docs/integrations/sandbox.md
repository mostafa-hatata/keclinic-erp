# Integrations sandbox (test without partner keys)

`apps/platform/scripts/mock-partners.mjs` fakes KeChat, KePixel and a clinic's own webhook endpoint, so the whole flow (OAuth connect, API keys, signed webhooks, retries, the delivery log) can be tested before real credentials arrive.

```bash
node apps/platform/scripts/mock-partners.mjs            # :4010 KeChat, :4011 KePixel, :4012 clinic endpoint

cd apps/platform
KECHAT_BASE_URL=http://localhost:4010 KECHAT_CLIENT_ID=kc KECHAT_CLIENT_SECRET=kcs \
KEPIXEL_BASE_URL=http://localhost:4011 KEPIXEL_CLIENT_ID=kp KEPIXEL_CLIENT_SECRET=kps KEPIXEL_SIGNING_SECRET=kp_sign \
INTEGRATIONS_TICK_MS=3000 PORT=3001 pnpm dev
```

- KeChat: Integrations → KeChat → Connect. The mock approves at once and reports one connected number. Messages and webhooks show in the mock's output with `signature OK`.
- KePixel: Integrations → KePixel → Connect (clinic country Egypt). Events and a sample spend row come back from the mock.
- Webhooks & API: Integrations → Webhooks & API. Add `http://localhost:4012/hook` (dev mode allows http and localhost; production only allows public https). To check signatures, restart the mock with `MOCK_CLINIC_WEBHOOK_SECRET=<whsec_… shown once>`. `http://localhost:4012/fail` always answers 500, to see retries and the "Resend failed" button.

In production `WEBHOOKS_ALLOW_PRIVATE` stays unset: endpoints must be public https, and the host is resolved again before every send so a DNS change cannot point a webhook at an internal address.

## When the real keys arrive

Set on the server (Coolify env), then redeploy once:

| Partner | Variables |
|---|---|
| KeChat | `KECHAT_CLIENT_ID`, `KECHAT_CLIENT_SECRET` (and `KECHAT_BASE_URL` only for their sandbox) |
| KePixel | `KEPIXEL_CLIENT_ID`, `KEPIXEL_CLIENT_SECRET`, `KEPIXEL_SIGNING_SECRET` |
| Both | `INTEGRATIONS_KEY` (32+ random chars) to encrypt tokens at rest |

An integration flips from "in progress" to "available" on its own once its variables are set.
