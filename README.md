# Print Out a Practice Page: going live

Same setup as Note Builder and the IEP Builder:

- **GitHub Pages** shows the page (`index.html`, `sq.css`, `art/`, `fonts/`).
- **Vercel** runs `api/generate.js`, which holds your Anthropic API key and talks to Claude.

Both come from the same GitHub repo.

## 1. Make the repo
1. On github.com (signed in as **slpcarrie**), click **New repository**.
2. Name it **`words-of-power-builder`**, set it to **Public**, and click **Create repository**.
3. Click **uploading an existing file**. Drag in everything inside this folder: `index.html`, `sq.css`, `README.md`, and the `api`, `art` and `fonts` folders. Then click **Commit changes**.
   - Check that `api/generate.js`, `art/…png` and `fonts/…` show up as folders in the repo, not loose files.

## 2. Turn on GitHub Pages
1. In the repo, go to **Settings → Pages**.
2. Under **Source**, pick **Deploy from a branch**, then **main** and **/(root)**, and click **Save**.
3. After a minute or two, the page is at `https://slpcarrie.github.io/words-of-power-builder/`.
   - If GitHub Pages times out (this has happened before), just retry, or make a tiny edit to README.md to trigger a fresh deploy.

## 3. Connect Vercel (the AI part)
1. On vercel.com, click **Add New → Project** and **Import** the `words-of-power-builder` repo.
2. Leave every setting as it is and click **Deploy**.
3. Go to **Settings → Environment Variables** and add:
   - **Key:** `ANTHROPIC_API_KEY`  ← just this name
   - **Value:** your `sk-ant-…` key  ← the actual key goes here, not in the Key box
4. Go to **Deployments**, click **⋯** on the latest one, and choose **Redeploy**. The key only takes effect after a redeploy. Skipping this step caused the 401 error last time.
5. Check the project's domain. If it's **`words-of-power-builder.vercel.app`**, you're done. If Vercel gave it a different name, open `index.html` in GitHub, find `API_ENDPOINT` near the top of the script, and change the URL to `https://YOUR-VERCEL-NAME.vercel.app/api/generate`.

## 4. Test it
Open `https://slpcarrie.github.io/words-of-power-builder/` and make one page from start to finish:
1. Enter a skill, answer the question, and make the page.
2. Request an edit.
3. Download the PDF.

Do **not** test on the vercel.app address. Always test the github.io page.

## 5. Put it in the Hub
Embed the github.io URL in Mighty Networks the same way as your other tools. Then make one more test page **inside the Hub**, because embedded pages sometimes block downloads. If the PDF won't download there, link to the github.io page instead of embedding it.

## Updating later
Edit the files in GitHub. GitHub Pages and Vercel both update on their own after each commit.

## If something breaks
- **"The page builder service returned an error (401)"**: the key is wrong, or you haven't redeployed since adding it.
- **"(404)"**: `API_ENDPOINT` doesn't match your Vercel URL.
- **Nothing happens / CORS error in the console**: the page is being served from an address that isn't on the allowed list at the top of `api/generate.js`.
- **Cost:** each page is one or two calls to Claude, a few cents at most. This is billed to your Anthropic console account, not your Claude subscription.
