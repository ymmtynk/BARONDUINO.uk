# BARONDUINO support form deployment

Create a managed Turnstile widget for baronduino.uk. Set Worker variables TURNSTILE_SITE_KEY, SUPPORT_FROM and SUPPORT_TO, and set TURNSTILE_SECRET as a Worker secret. Use support@baronduino.uk as the verified destination and restrict the email binding to that address. Onboard a sending subdomain for SUPPORT_FROM. Preserve the existing Workspace MX and GitHub Pages DNS records at the root.

Deploy the Worker using wrangler.toml. The only new hostname is support-api.baronduino.uk. The front end fetches the site key at runtime and sends the form to that hostname. Test the Worker and confirm delivery to the official inbox, including Reply-To, before merging the form changes into the public branch.
