# Pulse • ER triage simulator

**Windows 10/11 · VS Code · PowerShell · Local portfolio project**

Your first goal is to sign in and see eight occupied beds. All source files are included. You can run the app first and learn one file at a time. Use fictional cases only. This is a programming exercise. Never use it to prioritize care, allocate real beds or monitor patients.

![The running board on a fresh database](views/board.png)

## Part 1 — Check what you already have

You already use VS Code. Keep it. I could not inspect your Job Analyser computer or its extension list. You can reuse working system tools and extensions. Keep the two project folders, passwords, databases and dependencies separate.

1. Open VS Code. Select **Terminal → New Terminal**. In the terminal toolbar open the arrow beside +, choose **Select Default Profile → PowerShell**, then click +. Look for a prompt beginning with PS. If you see >>>, you are inside Python. Type exit() and press Enter.
2. Run these checks **one line at a time**. Do not type the prompt.

~~~powershell
docker --version
docker compose version
docker info --format '{{.OSType}}'
~~~

**Expected** Docker version, Docker Compose version, then linux. If all three work, skip Part 2. If only the first two work, start Docker Desktop from Start, wait for the engine and retry the last command. If the output says windows, switch Docker Desktop to Linux containers.

3. Optional inventory from Job Analyser. Skip any missing tools here. Docker provides the runtime for this project.

~~~powershell
node --version
npm.cmd --version
py --version
git --version
code --list-extensions
~~~

A version or extension ID means it is present. A command error can also mean a PATH issue. In VS Code press **Ctrl+Shift+X**, search **@installed** and look for **Python** and **Pylance** by Microsoft, **Prettier** by Prettier, and **Container Tools** by Microsoft. If you see Enable, click it. If you see Disable, it already works. To add a missing helper, clear the search, search its name, check publisher and click Install. All are optional. TypeScript support comes with VS Code.

**Skip separate installs** of Node, Python, PostgreSQL, Redis, Celery and FastAPI. No Live Server, npm install, virtual environment, SQL GUI or cloud account is needed. Editor warnings about missing container packages can appear on Windows.

## Part 2 — Install Docker only if missing

1. Open **Settings → System → About → System type**. For a typical Intel or AMD 64-bit PC choose Windows x86_64. For ARM hardware use the compatible ARM installer where supported. Check [Docker's Windows requirements and download](https://docs.docker.com/desktop/setup/install/windows-install/). Keep several GB free for images and build files.
2. Open Start, search PowerShell, right-click **Run as administrator**. This is the only setup step that may need an administrator. Check WSL.

~~~powershell
wsl --status
wsl --version
~~~

If WSL is missing, run the following, then restart Windows when prompted. If it is already installed, skip the install line.

~~~powershell
wsl --install --no-distribution
~~~

Update WSL if Docker requests it.

~~~powershell
wsl --update
~~~

3. Run Docker Desktop Installer. Select the WSL 2 backend when offered. Finish, restart if asked, launch Docker Desktop and wait for the engine. In Settings → General check the WSL 2 engine option if shown. If virtualization is unavailable, check Task Manager → Performance → CPU → Virtualization and follow your PC manufacturer's instructions.
4. Close administrator PowerShell. Reopen VS Code normally. Repeat Part 1. Continue when the result is linux.

## Part 3 — Open the right folder

1. Download Pulse.zip. In File Explorer right-click it → **Extract All**. Choose a location outside Job Analyser, for example C:\Projects. Open the extracted folder until you see **compose.yaml**.
2. In VS Code choose **File → Open Folder** and select that folder. Review the files before trusting the workspace. Press Ctrl+Shift+E. Your Explorer should look like this.

~~~text
Pulse/
  README.md         this guide (Ctrl+Shift+V previews it)
  setup.ps1         generates private passwords
  compose.yaml      starts five services
  .gitignore        excludes secrets and generated folders
  api/
    Dockerfile
    requirements.txt
    main.py         authentication, storage, worker, API, socket
    test_unit.py
  web/
    Dockerfile
    .dockerignore
    package.json
    package-lock.json
    tsconfig.json
    app/
      layout.tsx    page title and global stylesheet
      page.tsx      sign-in, dashboard, forms, live connection
      style.css     colors, spacing, responsive layouts
  views/            screenshots
~~~

3. Close old Job Analyser terminals. Choose Terminal → New Terminal. Right-click the terminal tab → Rename → **1 Setup**. Click + twice and rename the others **2 Logs** and **3 Checks**. All three are ordinary PowerShell tabs. Keep them in the folder containing compose.yaml. In each, run the following.

~~~powershell
Get-Location
Test-Path .\compose.yaml
~~~

**Expected** your extracted folder and True. If False, open the correct folder with File → Open Folder and create new terminals. Do not change into api or web for the commands below.

## Part 4 — Create private logins

**Terminal 1 Setup**. Open setup.ps1 in Explorer and read it. It creates five random values locally and keeps an existing .env. Run once.

~~~powershell
.\setup.ps1
docker compose config --quiet
~~~

**Expected** Created .env or Existing .env kept. The second command normally prints nothing on success. If Windows blocks scripts, open setup.ps1, select its reviewed contents and run those lines in Terminal 1 using VS Code's Run Selected Text in Active Terminal command. Leave your system execution policy unchanged.

Open **.env** in Explorer. DB_PASS is for PostgreSQL. ADMIN, NURSE, DOCTOR and SENIOR are account passwords. Copy only the characters after the equals sign for the chosen role. Keep this file private. Never paste it in chat, GitHub or a screenshot. Keep the same DB_PASS for the lifetime of your database volume.

## Part 5 — Start the services

**Terminal 1 Setup**. Run these in order. Wait for each command to finish.

~~~powershell
docker compose up -d db cache
docker compose ps
~~~

You should see db and cache. Wait until both report healthy. Images download on first use. Next build and start the API and simulator.

~~~powershell
docker compose up -d --build api worker
~~~

**Terminal 2 Logs**. Leave this running. Ctrl+C here stops watching logs and leaves services running.

~~~powershell
docker compose logs --tail 30 -f api worker
~~~

Look for Uvicorn startup. **Terminal 3 Checks** runs the health check.

~~~powershell
Invoke-RestMethod http://localhost:8000/health
~~~

Expected after startup

~~~text
api   stream
---   ------
True  True
~~~

The worker builds a synthetic model and creates the first 12 beds automatically. If stream is False, wait a few seconds and retry. Persistent False means check worker logs. Do not run seed.py. Open [API reference](http://localhost:8000/docs) to inspect schemas. Use the frontend for authenticated actions because the server checks browser origins.

**Terminal 1 Setup**. Start the frontend.

~~~powershell
docker compose up -d --build web
docker compose ps
~~~

**Expected** five running services. The web build can take several minutes. Once installed, the shortcut for starting the entire project is in Part 12.

## Part 6 — Sign in and check the board

Open [http://localhost:3000](http://localhost:3000) in Edge or Chrome. Use localhost exactly. The sign-in page is at the root. Choose admin, paste ADMIN from .env and click **Sign in**. Close the .env editor tab before presenting.

![Staff sign in](views/login.png)

Expect **8 / 12 occupied, 4 available, 0 waiting** on first use. The alert count varies. Watch the Live clock and heart-rate traces for several seconds. Each card shows heart rate, oxygen saturation and blood pressure. Click B01 to inspect its recent samples. Press Escape to close. Type Cardiac in search, clear it, then choose Available. Return the filter to All. Click Occupied to return to the whole board.

![Narrow phone layout](views/mobile.png)

For a phone preview on the same computer press F12, then Ctrl+Shift+M in Edge or Chrome. Set width to 390. Swipe the navigation horizontally for more tabs. The app is bound to your computer. No LAN access is required.

## Part 7 — Try admission, priority and discharge

![Admission dialog](views/admit.png)

Start from the first-use counts. Click **Admit case → Critical → Confirm admission**. Wait for 9 / 12 and three available beds. Cases use automatic IDs. No names or personal details are collected.

1. Admit three more cases, waiting for each update. All 12 beds should now be occupied.
2. Admit Low, then Critical. Open Waiting room. Critical appears first even though Low arrived earlier. Ties keep arrival order.
3. Open Bed board → B02 → Discharge → confirm. Wait for the next snapshot. The critical case takes B02. Occupancy stays 12 and one case remains waiting.
4. Discharge two more occupied cases. The first takes the remaining waiting case, the second leaves a free bed. Click that free bed → Start maintenance. Available decreases by one. Click the same bed → Restore bed.
5. Ward names are visual labels. The simulator picks the first free bed across all wards. It does not check age, specialty or equipment suitability.

## Part 8 — Alerts and analytics

![Alert review](views/alerts.png)

Click **Alerts**. When a simulated case first reaches index 65 or above it gets one alert. Leave one open for five minutes from its displayed creation time. Keep the worker running. Open an InPrivate or Incognito window, visit localhost:3000 and sign in as senior using SENIOR. A senior review prompt appears for an open escalated alert. This is an in-app notification only. Acknowledge it, then choose Include history. The acknowledging role appears. Discharge closes any open alert for that case.

![Analytics](views/analytics.png)

Open Analytics. The trace shows mean anomaly index for up to 60 occupied samples. The counts show the current severity mix and six hourly arrival buckets including the current hour. Seed cases count as arrivals. Values change with each run.

**How to explain the ML** The worker generates readings influenced by the selected severity. An Isolation Forest trained on synthetic reference values scores the last ten readings averaged by feature. Inputs are heart rate, oxygen saturation and systolic pressure. The displayed index is a scaled anomaly score. It is neither a percentage nor a validated forecast. The queue uses the manually selected severity.

## Part 9 — Verify permissions and tests

| Account | Admit and acknowledge | Discharge | Maintenance |
|---|---|---|---|
| nurse | Yes | No | No |
| doctor | Yes | Yes | No |
| senior | Yes | Yes | No |
| admin | Yes | Yes | Yes |

Sign out with the arrow next to your role. Try nurse in a private window and open an occupied bed. Discharge should be absent. The API also enforces these restrictions. Sessions expire in one hour. A refresh returns to the login screen. Ten sign-in attempts per minute are allowed per source address.

**Terminal 3 Checks**

~~~powershell
docker compose exec api python -m unittest -v
~~~

Expected two tests followed by OK. They cover queue ordering and the escalation boundary at 299 and 300 seconds, including an acknowledged alert. They use temporary in-memory cases.

Test a connection interruption with the board open.

~~~powershell
docker compose stop worker
~~~

After about five seconds expect Connecting and paused controls. Restore service immediately after the check.

~~~powershell
docker compose start worker
~~~

Expect the live board to return. If needed, sign in again.

## Part 10 — Learn and customize the source in VS Code

Use Ctrl+P to open each file and Ctrl+F for the indicated term. Save with Ctrl+S. All files already contain the code.

1. **compose.yaml** links services by name. PostgreSQL stores one locked JSON snapshot for this single-unit demo. Redis holds expiring snapshots, sessions and the task queue. Only the web and API ports are published on loopback.
2. **api/main.py** → seed sets the starting occupancy. Editing it affects new databases only. admit sorts cases and assign fills beds. state serializes changes. tick computes new samples every second. escalate handles the timer. login checks Argon2 hashes. action checks permissions. live sends Redis snapshots through a native WebSocket. Keep one worker scheduler.
3. **web/app/page.tsx** → search Staff sign in to edit the welcome text. Search Bed board for navigation and Confirm admission for the form. Search WebSocket for reconnect behavior. The page uses React state and native SVG charts.
4. **web/app/style.css** → find --mint. Try changing #58e4c1 to #72e5ff. Save. **Terminal 1** runs the next command. Refresh the browser and verify the accent changed. Undo and rebuild to restore.

~~~powershell
docker compose up -d --build web
~~~

After changes to Python, run both commands from the root in **Terminal 1**.

~~~powershell
docker compose up -d --build api worker
docker compose exec api python -m unittest -v
~~~

The original outline used Next 14, Tailwind, shadcn, Recharts and JWT. This edition uses Next 16, TypeScript, custom CSS, Lucide icons, SVG and opaque HttpOnly SameSite sessions. Redis snapshots replace Pub/Sub. The worker uses Celery Beat. This keeps the guided build self-contained without a previous session's auth files.

## Part 11 — Fix common errors

| Symptom | What to do |
|---|---|
| docker is not recognized | Finish Docker Desktop installation and reopen VS Code. Run Part 1 again. |
| Cannot connect to daemon | Launch Desktop and wait for Linux engine startup. |
| No configuration file | Check Test-Path in Part 3. |
| Missing DB_PASS | Confirm the filename is .env in the same folder as compose.yaml. Repeat Part 4. |
| Password authentication failed for postgres | Restore the original DB_PASS used when this volume was created. Do not delete the volume to troubleshoot. |
| Port already allocated | Stop your old Job Analyser server in its own terminal with Ctrl+C. Check Docker Desktop → Containers for other projects using 3000 or 8000. Stop only a service you recognize. Retry Part 5. |
| Invalid login | Match the role and password, remove spaces and wait a minute if rate limited. Use localhost on both ports. |
| Blank or Connecting | Check health, then use the log commands below. Confirm the worker runs. |
| Certificate error | Check system time, trusted certificates and network proxy with your administrator. Keep TLS verification enabled. |
| Disk full | Check Docker Desktop disk allocation and free space. Preserve database volumes. |

**Terminal 3 Checks**

~~~powershell
docker compose ps -a
docker compose logs --tail 50 web
docker compose logs --tail 50 api worker
docker compose logs --tail 30 db cache
~~~

## Part 12 — Stop, restart and present

In **Terminal 2** press Ctrl+C to exit the log viewer. In **Terminal 1** stop the app.

~~~powershell
docker compose down
~~~

The PostgreSQL volume survives. Avoid the -v option, which deletes stored cases. Next day, launch Docker Desktop, open the same folder in VS Code and use **Terminal 1**.

~~~powershell
docker compose up -d --build
docker compose ps
~~~

Visit localhost:3000 again. Do not regenerate passwords or reseed. For a demo, show search, admit a fictional case, open two browser sessions to show live updates, demonstrate a restricted nurse account, then show analytics.

**Scope** Local training only. Role accounts share credentials per role. The developer controls the private .env file. This version has no individual identity management, external paging, production TLS, independent audit trail, retention policy or clinical validation. Do not publish it, feed it real records or expose Docker ports to a network. Before sharing source, exclude .env, logs and all local data.
