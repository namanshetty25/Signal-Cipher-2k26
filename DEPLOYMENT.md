# Deploy Signal Cipher on Vercel

The existing Signal Cipher project is connected to the GitHub repository. Pushes to `main` deploy to Production. The Atlas connection, session signing key and answer key are configured in Vercel's Production environment. Preview deployments require their own database and secrets if you want to exercise sign-in or answer checking there.

## Set up a separate Vercel project

1. Import the repository as a Vercel project. Use the **Vite** preset and **Node.js 22.x**. The included configuration serves the built pages and sends API requests to a Node function on the same domain.
2. Connect a MongoDB Atlas database through the Vercel Marketplace. Use a database account with read and write permissions on the event database. Set `TEAM_MONGODB_URI` to the Atlas connection string as a Vercel **Secret**, or use the integration-provided `MONGODB_URI`. Set `TEAM_MONGODB_DB` if you want a database name other than `signal_ciphers`. Use a separate database or database name for Preview deployments.
3. Add `TEAM_SESSION_SECRET` as a Vercel Secret. Generate a separate random value for each environment using a password manager or `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
4. Add `SIGNAL_SOLUTIONS_V4_JSON` as a Vercel Secret. Copy its value privately from `server/data/solutions-v4.json`, which contains six entries in challenge order. Do not add this file to Git or put the value in a `VITE_*` variable. The same file supplies the local preview. The local `server/data/organizer-flags.txt` lists the flags for organizer testing and is excluded from Git and deployment.
5. To offer Google sign-in, create a Google OAuth web client and register `https://YOUR-DOMAIN/api/team/google/callback` as an authorized redirect URI. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` in the corresponding Vercel environment. Store the client secret as a Secret.
6. Deploy after setting the environment variables. Register a test team, solve a challenge, sign out and sign back in. Check the public leaderboard in a signed-out window.

Atlas stores team names, primary email addresses, bcrypt password hashes, challenge progress and timer records. The browser receives a signed HttpOnly session cookie, with Secure enabled on Vercel. Public standings expose team labels, solve counts and times. Answer checking runs on the server, and explanations are available to teams after the corresponding challenge is solved.

The organizer dashboard is available at `/admin`. Set `EESA_ADMIN_PASSWORD_HASH` as a Vercel Secret containing the base64-encoded bcrypt hash of a separate organizer passphrase. Rotating the hash invalidates existing organizer sessions after redeployment.

Password registration records the primary email as entered. It does not verify mailbox ownership or provide password-reset email. Google verifies the email address for Google sign-in. Keep the organizer answer file and Vercel secrets accessible only to event staff. If an answer key was previously published, replace those answers before a live competition.

Local SQLite progress and hosted Atlas progress are separate. Teams from the local preview can still use their original team name to sign in and add a primary email. Deploying creates a fresh hosted standings table unless you separately migrate existing team records.
