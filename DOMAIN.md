# Connecting hrdefender.org to the website

The site is hosted free on **GitHub Pages** from this repository. The domain **hrdefender.org** is registered at
**Namecheap** (nameservers `dns1/dns2.registrar-servers.com`).

Below, **`USERNAME`** means the GitHub account that owns this repository (as in `github.com/USERNAME/hrdefender`).
If the repository ever moves to another account, only the `www` record and the TXT verification record change;
the four A records stay the same.

Do the steps in this order. Steps 1 to 3 are at Namecheap (the domain owner's account). Steps 4 to 6 are in GitHub.

---

## 1. Verify the domain in GitHub first (prevents domain takeover)

1. GitHub → your profile picture → **Settings** → **Pages** (left menu, under "Code, planning, and automation").
2. **Add a domain** → type `hrdefender.org` → **Add domain**.
3. GitHub shows a **TXT record**, something like
   `Host: _github-pages-challenge-USERNAME` · `Value: 1a2b3c...`
4. Add that TXT record at Namecheap (step 2 below), wait a few minutes, then click **Verify**.

## 2. Log in to Namecheap → Domain List → hrdefender.org → **Manage** → **Advanced DNS**

**Delete** the parking records that Namecheap added by default:

- `CNAME Record  www  parkingpage.namecheap.com`
- `URL Redirect Record  @  http://www.hrdefender.org`

## 3. Add these records (Host Records → **Add New Record**)

| Type | Host | Value | TTL |
|---|---|---|---|
| A Record | `@` | `185.199.108.153` | Automatic |
| A Record | `@` | `185.199.109.153` | Automatic |
| A Record | `@` | `185.199.110.153` | Automatic |
| A Record | `@` | `185.199.111.153` | Automatic |
| AAAA Record | `@` | `2606:50c0:8000::153` | Automatic |
| AAAA Record | `@` | `2606:50c0:8001::153` | Automatic |
| AAAA Record | `@` | `2606:50c0:8002::153` | Automatic |
| AAAA Record | `@` | `2606:50c0:8003::153` | Automatic |
| CNAME Record | `www` | `USERNAME.github.io.` | Automatic |
| TXT Record | `_github-pages-challenge-USERNAME` | *(value from step 1)* | Automatic |

Click the green ✓ on each row to save.

## 4. Point the repository at the domain

GitHub → `USERNAME/hrdefender` → **Settings** → **Pages** → **Custom domain** → type `hrdefender.org` → **Save**.
GitHub runs a DNS check; it turns green once Namecheap's records have spread (usually 10 to 60 minutes, at most 24 to 48 hours).

## 5. Turn on HTTPS

On the same page tick **Enforce HTTPS** (it becomes clickable once the certificate is issued, usually within an hour).

## 6. Check

- https://hrdefender.org → Persian home page
- https://www.hrdefender.org → redirects to https://hrdefender.org
- https://hrdefender.org/en/ → English home page

You can watch DNS spread at https://dnschecker.org/#A/hrdefender.org.

---

## Email: receiving messages at info@hrdefender.org

The site shows only `info@hrdefender.org`. Namecheap forwards that address to the editor's private Gmail, so the
personal address never appears on the public site or in this public repository.

### A. Turn on forwarding (Namecheap, about 5 minutes)

1. Domain List → hrdefender.org → **Manage** → **Advanced DNS** → section **Mail Settings** → choose **Email Forwarding** → ✓ save.
   (Namecheap adds its own MX and SPF records; they do not conflict with the website records above.)
2. Tab **Domain** → section **Redirect Email** → **Add Forwarder**:
   Alias `info` → Forward to *the editor's Gmail address* → ✓ save.
3. Test: from any other email account send a message to info@hrdefender.org. It should arrive in Gmail within a minute or two (check Spam the first time and mark it "Not spam").

### B. Activate the website forms (one time)

The contact form and the subscription form send through **FormSubmit** (free, no account) to info@hrdefender.org.

1. After step A works, open https://hrdefender.org/contact.html (or the github.io preview) and send one test message.
2. FormSubmit emails an **Activate Form** link to info@hrdefender.org, which arrives in Gmail. Click it.
3. From then on every contact message and every subscription request arrives in Gmail as a neat table.
4. Optional: FormSubmit's confirmation email also gives a random alias (like `a1b2c3d4...`). Replacing the address in
   `CONFIG.formEndpoint` in `build.mjs` with that alias hides even info@ from the page source.

Until the form is activated, submissions show an error message on the page asking people to email directly.

### Replying from info@hrdefender.org (optional)

Forwarding only receives. To reply *as* info@hrdefender.org from Gmail, use Namecheap Private Email or another mailbox
provider with SMTP, then add it in Gmail → Settings → Accounts → **Send mail as**.

## Alternative: Cloudflare Pages

If readers in Iran report the site loading slowly, the same repository can be deployed to **Cloudflare Pages**
(build command `node build.mjs`, output folder `dist`), and the domain moved to Cloudflare's free DNS.
Nothing in the code needs to change.
