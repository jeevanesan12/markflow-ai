# MARKFLOW AI — Jenkins CI/CD Integration Guide

This guide documents how **Jenkins** Continuous Integration and Continuous Delivery (CI/CD) integrates with **MARKFLOW AI** (`D:\nectar`) without altering existing application functionality, UI/UX, Dockerfiles, or Vercel/Render/MongoDB Atlas deployments.

---

## 1. CI/CD Architecture Diagram

```text
Developer Push / Pull Request (GitHub)
        │
        ├──► Native Cloud CD (if GitHub auto-deploy is enabled)
        │         ├──► Vercel (builds frontend/)
        │         └──► Render (builds backend/ + runs npm start) ──► MongoDB Atlas
        │
        └──► GitHub Webhook (POST /github-webhook/)
                  │
                  ▼
         Jenkins Declarative Pipeline (Jenkinsfile)
           ├── 1. Checkout (branch + short commit SHA)
           ├── 2. Environment Validation (Node, npm, repo structure check)
           ├── 3. Backend Dependency Installation (backend: npm ci)
           ├── 4. Backend Build (backend: npm run build / tsc)
           ├── 5. Backend Tests (backend: npm run test:ci -> archives reports/jest-report.json)
           ├── 6. Frontend Dependency Installation (frontend: npm ci)
           ├── 7. Frontend Build (frontend: tsc -b && vite build)
           ├── 8. Docker Build (reuses backend/Dockerfile & frontend/Dockerfile; commit-tagged)
           ├── 9. Deploy (Opt-In Hook, disabled by default to avoid duplicate deploys)
           └── 10. Pipeline Summary & Safe Workspace Cleanup (preserves DBs/volumes)
```

---

## 2. Jenkins Installation & Startup on Windows

1. **Install Java LTS (JDK 17 or JDK 21):**
   - Jenkins requires Java 17 or 21. Install Eclipse Temurin JDK 17/21 MSI and verify:
     ```powershell
     java -version
     ```
2. **Download and Install Jenkins for Windows:**
   - Download the official **Windows `.msi` LTS installer** from [jenkins.io/download](https://www.jenkins.io/download/).
   - During setup, choose **Run service as LocalSystem** (or a Windows service account with access to Node.js, Git, MongoDB, and Docker Desktop) and leave the default port as `8080` (or pick an open port if `8080` is occupied).
3. **Start / Verify the Windows Service:**
   ```powershell
   Get-Service jenkins
   Start-Service jenkins   # if stopped
   ```
4. **Complete Initial Unlock Wizard:**
   - Open `http://localhost:8080`.
   - Read the initial admin password shown in the installer prompt (default: `C:\ProgramData\Jenkins\.jenkins\secrets\initialAdminPassword`).
   - Choose **Install suggested plugins** and create your admin user.

---

## 3. Required Jenkins Plugins

Install or verify these plugins under **Manage Jenkins → Plugins**:

| Plugin | Purpose |
| :--- | :--- |
| **Pipeline** (`workflow-aggregator`) | Runs Declarative `Jenkinsfile` pipelines |
| **Git** (`git`) | Checks out repository branches and commit metadata |
| **GitHub** (`github`) | Enables `triggers { githubPush() }` webhook triggers |
| **GitHub Branch Source** (`github-branch-source`) | Required for **Multibranch Pipeline** + Pull Request validation |
| **Docker Pipeline** (`docker-workflow`) | Supports optional `docker.withRegistry(...)` pushes |
| **Credentials Binding** (`credentials-binding`) | Injects secrets securely via `withCredentials` |
| **Timestamper** (`timestamper`) | Supports `options { timestamps() }` |
| **JUnit** (`junit`) | Publishes `junit.xml` automatically if added in the future |

---

## 4. Required Agent Tools & Versions

Ensure the Jenkins agent (`PATH` visible to the Jenkins service) has:

| Tool | Expected / Verified Version | Notes |
| :--- | :--- | :--- |
| **Node.js** | `v20+` LTS or `v24.x` (verified locally on `v24.15.0`) | Must match modern TS/Vite requirements; Docker uses `node:22-alpine` |
| **npm** | `10+` (verified locally on `11.12.1`) | Supports `npm ci` against `package-lock.json` |
| **Git** | `2.x` | Required for checkout and commit short SHA tagging |
| **MongoDB** | `7.0+` reachable at `MONGO_URI_TEST` | Required when `RUN_BACKEND_TESTS=true` (`127.0.0.1:27017` by default) |
| **Docker Desktop** | Docker Engine running | Required when `RUN_DOCKER_BUILD=true` |

> **Windows Service Tip:** If `node` or `docker` works in your user terminal but Jenkins says `'node' is not recognized`, add the Node.js (`C:\Program Files\nodejs\`) and Docker paths to the **System Environment Variables → Path**, then restart the `jenkins` Windows service.

---

## 5. Creating the Pipeline Job & Connecting GitHub

### Option A: Single-Branch Pipeline Job (Recommended for quick setup)
1. Open **Jenkins Dashboard → New Item**.
2. Enter item name: `markflow-ai-ci`.
3. Select **Pipeline** and click **OK**.
4. Under **Build Triggers**, check **GitHub hook trigger for GITScm polling** (matching `githubPush()` in `Jenkinsfile`).
5. Under **Pipeline**:
   - **Definition:** `Pipeline script from SCM`
   - **SCM:** `Git`
   - **Repository URL:** `https://github.com/<your-username>/<your-repo>.git`
   - **Credentials:** Select `markflow-github-pat` if private (leave `- none -` for public repos)
   - **Branch Specifier:** `*/main`
   - **Script Path:** `Jenkinsfile`
6. Click **Save**.

### Option B: Multibranch Pipeline (Adds Automatic Pull Request Validation)
1. **New Item → Multibranch Pipeline** (`markflow-ai-multibranch`).
2. Add **Branch Sources → GitHub**.
3. Configure **Credentials** (`markflow-github-pat`) and repository owner/name.
4. Ensure **Discover pull requests from origin** is enabled in Behaviors so Jenkins automatically builds PRs alongside branch pushes.
5. Set **Build Configuration → Mode:** `by Jenkinsfile`, **Script Path:** `Jenkinsfile`.

---

## 6. GitHub Webhook Setup

1. Ensure Jenkins is reachable by GitHub over HTTPS:
   - If running on a cloud VM: use `https://<your-jenkins-domain>`.
   - If running locally on Windows (`http://localhost:8080`): expose port `8080` temporarily using a tunnel (e.g., `ngrok http 8080` or Cloudflare Tunnel) so GitHub can deliver webhooks.
2. In your **GitHub Repository → Settings → Webhooks → Add webhook**:
   - **Payload URL:** `https://<your-jenkins-host>/github-webhook/` *(trailing slash required)*
   - **Content type:** `application/json`
   - **Secret:** Optional shared secret configured in **Manage Jenkins → System → GitHub → Advanced → Shared secret**
   - **Which events:** Select **Just the push event** (or **Let me select individual events** → check **Pushes** and **Pull requests** for Multibranch PR validation).
3. Click **Add webhook**.

> **Status Note:** Because this workspace has no configured GitHub remote/Jenkins server yet, GitHub webhook delivery is **not active** until you push to GitHub and complete steps 1–3 above.

---

## 7. Secure Credential IDs (Never Hardcoded)

Configure only the credentials you actually need under **Manage Jenkins → Credentials → System → Global credentials**:

| Credential ID | Jenkins Type | Purpose | Required? |
| :--- | :--- | :--- | :--- |
| `markflow-github-pat` | Username with password | Private GitHub clone/fetch (username + GitHub Fine-Grained PAT) | Only if repo is private |
| `markflow-mongo-uri-test` | Secret text | Custom `MONGO_URI_TEST` connection string for `Backend Tests` | Optional (defaults to `mongodb://127.0.0.1:27017/markflow_ai_test`) |
| `markflow-docker-registry` | Username with password | Registry login when pushing built images (`PUSH_DOCKER_IMAGES=true`) | Optional |
| `markflow-render-deploy-hook` | Secret text | Render Web Service Deploy Hook URL (only when `TRIGGER_DEPLOY_HOOKS=true`) | Optional |
| `markflow-vercel-deploy-hook` | Secret text | Vercel Project Deploy Hook URL (only when `TRIGGER_DEPLOY_HOOKS=true`) | Optional |

Pipeline environment variables (set in **Manage Jenkins → System → Global properties** only if pushing images):
- `DOCKER_REGISTRY` (e.g. `ghcr.io` or `docker.io`)
- `DOCKER_REGISTRY_CREDS_ID` (`markflow-docker-registry`)

---

## 8. Running & Verifying Builds

### Manual Build
1. Open the job in Jenkins and click **Build with Parameters** (note: on the very first run before Jenkins reads `Jenkinsfile` parameters, click **Build Now** once).
2. Configure run parameters as needed:
   - `RUN_BACKEND_TESTS` (`true`): Runs `npm run test:ci` inside `backend/`.
   - `RUN_DOCKER_BUILD` (`true`): Builds `markflow-ai-backend:<tag>` and `markflow-ai-frontend:<tag>`.
   - `PUSH_DOCKER_IMAGES` (`false`): Keeps Docker images local unless registry credentials are explicitly configured.
   - `TRIGGER_DEPLOY_HOOKS` (`false`): Leaves production deploys to Vercel/Render GitHub auto-deploy unless opted in.
   - `VITE_API_BASE_URL` (`/api`): Passed into `frontend` build and `frontend/Dockerfile` `--build-arg`.

### Verifying Automatic Webhook Builds
1. Push a commit to `main` (or open a PR on a Multibranch job).
2. In **GitHub → Settings → Webhooks → Recent Deliveries**, confirm HTTP `200`.
3. In Jenkins job sidebar, open **GitHub Hook Log** and verify a new build started automatically.

---

## 9. Verifying Docker Image Creation

After the `Docker Build` stage succeeds, verify locally on the Jenkins host:

```powershell
docker images markflow-ai-backend
docker images markflow-ai-frontend
```

Security check — verify `.env` files were **not** baked into either image (enforced by `backend/.dockerignore` and `frontend/.dockerignore`):

```powershell
docker run --rm --entrypoint sh markflow-ai-backend:latest -c "ls -la /app"
```

> **Safety Guarantee:** The `Jenkinsfile` never executes `docker rm`, `docker volume rm`, or database drop commands against running services, preserving existing MongoDB data and containers.

---

## 10. How Jenkins Works with Vercel, Render & MongoDB Atlas

| Component | Recommended Production Role | How Duplicates Are Prevented |
| :--- | :--- | :--- |
| **Vercel (Frontend)** | Native GitHub integration builds & deploys `frontend/` automatically on push | `TRIGGER_DEPLOY_HOOKS` defaults to `false` so Jenkins only runs CI `tsc -b && vite build` validation |
| **Render (Backend)** | Native GitHub integration builds & runs `backend/` (`npm ci && npm run build`, `npm start`) | `TRIGGER_DEPLOY_HOOKS` defaults to `false` so Render does not receive double triggers |
| **MongoDB Atlas** | Production database (never touched by CI) | `Backend Tests` uses isolated `MONGO_URI_TEST` (`markflow_ai_test`) |

If you ever **disable** GitHub auto-deploy on Render/Vercel and prefer Jenkins-gated CD on `main`:
1. Add Render and/or Vercel Deploy Hook URLs as Secret Text credentials (`markflow-render-deploy-hook`, `markflow-vercel-deploy-hook`).
2. Trigger builds with `TRIGGER_DEPLOY_HOOKS=true` (or update the parameter default after disabling auto-deploy in Render/Vercel).

---

## 11. Troubleshooting Failed Builds

- **MongoDB connection failure in `Backend Tests`:**
  - Verify Windows service `MongoDB` is running (`Start-Service MongoDB`) or set `markflow-mongo-uri-test` to a reachable test MongoDB instance.
- **`npm ci` fails with lockfile mismatch:**
  - Never edit `package.json` without regenerating `package-lock.json` via `npm install`.
- **Docker stage fails (`'docker' is not recognized` or `pipe/dockerDesktopLinuxEngine`):**
  - **PATH / CLI detection:** `Jenkinsfile` automatically resolves `docker.exe` from `DOCKER_BIN_DIR`, `PATH`, `Program Files\Docker\Docker\resources\bin`, and per-user installs (`C:\Users\*\AppData\Local\Programs\DockerDesktop\resources\bin`) and prepends it to `PATH` via `PATH+DOCKER`. If Docker is installed in a custom path, define `DOCKER_BIN_DIR` in **Manage Jenkins → System → Global properties → Environment variables** or add the folder to the Windows **System** `PATH`.
  - **Daemon / `LocalSystem` pipe access:** Start **Docker Desktop** on Windows and wait until `docker info --format "{{.ServerVersion}}"` succeeds. If `docker --version` passes in Jenkins under `LocalSystem` but `docker info` fails with pipe/permission errors, either grant your service account access in Docker Desktop / `docker-users`, configure Jenkins agent to run under your interactive user account (only with explicit approval), or re-run with `RUN_DOCKER_BUILD=false`.
- **Inspecting failed Jest results:**
  - Even when `Backend Tests` fails, `Jenkinsfile` runs `post { always { archiveArtifacts ... } }` so you can download `backend/reports/jest-report.json` directly from the failed Jenkins build page.
- **`'node' is not recognized` on Windows Jenkins service:**
  - Add Node.js to the **System** `PATH` (not just User `PATH`) and restart the `jenkins` service.
