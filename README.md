# NeuroFlow BioSense

**Connecting Biology, Nature and Intelligent Insights.**

NeuroFlow BioSense is a responsive gardening and composting workspace for
tracking plants, organic materials, observations, and small citizen-science
experiments. It uses React, TypeScript, Vite, Tailwind CSS, Firebase, Recharts,
React Hook Form, and Zod.

## What is implemented

- Firebase email/password registration, login, logout, and protected routes.
- User-scoped Firestore records for plants, observations, compost batches,
  feedstock, experiments, and measurements.
- Garden plant records with editable details, condition notes, and optional
  Firebase Storage photos.
- Plant observation form with leaf colour, symptoms, height, notes, and optional
  photo upload. This is record keeping, not automated disease diagnosis.
- Compost batch tracking, green/brown feedstock entries, condition and turning
  observations, temperature history, and transparent rule-based Compost Doctor
  tips. Doctor guidance is educational, not a laboratory-confirmed diagnosis.
- Research dashboard with charts built from recorded observations, experiment
  creation, observation history, and CSV export. No demo measurements are
  presented as real; correlation does not establish causation.
- BioSense chat interface with module and observation context, loading/errors,
  and retrieved references. Local development starts the integrated RAG API
  alongside the frontend; deployed environments still need a separately hosted
  API.

## Local setup

Requirements: Node.js 20.19+ or 22.12+, npm, Python 3.10+, and Ollama.

Before the first run, prepare the RAG backend, Ollama models, and local corpus
following [`backend/rag_agent/README.md`](./backend/rag_agent/README.md).

```sh
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set the Firebase values and `VITE_BIOSENSE_API_URL` in `.env.local` before using
authenticated features. `npm run dev` starts the RAG API and waits for it to be
ready before starting Vite; both services' logs appear in the terminal, and
Ctrl+C stops both. The app intentionally does not include credentials.
`npm run build` runs TypeScript checks and creates the production build in
`dist/`.

## Android app

The Android app is a Capacitor wrapper around the same responsive React app,
so it uses the same Firebase project and feature set. Configure the Firebase
and BioSense API values in `.env.local` before building.

Install Android Studio with the Android SDK, then build a locally installable
debug APK:

```powershell
npm install
npm run android:build
```

The APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`. To open the native
project in Android Studio, run `npx cap open android`. A release APK for
distribution needs a signing key and release signing configuration.

## Automated testing

The Selenium browser checks and five-user, one-minute load test run against a
local Vite preview at `http://127.0.0.1:4173`. Appium checks launch the Android
debug APK and verify the login screen and its client-side validation. They do
not submit real account credentials or write Firebase data.

Set `ANDROID_HOME` and `ANDROID_SDK_ROOT` in the terminals used for the APK
build and Appium server. Install the Appium Android driver once, start an
Android emulator, and start the Appium server in a separate terminal:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
npm run test:appium:setup
npx appium --address 127.0.0.1 --port 4723 --allow-insecure uiautomator2:chromedriver_autodownload
```

In another terminal, set the same SDK variables and run all tests with
`npm run test:all`. Individual suites can be run with
`npm run test:selenium`, `npm run test:appium`, or `npm run test:load`.
The generated Excel workbook is saved to
`test-results/NeuroFlow_Test_Report.xlsx`. Load testing is restricted to the
local preview; do not point it at production. GitHub Actions runs the same
checks on pushes and pull requests to `main`, and uploads the workbook as a
workflow artifact.

## Firebase setup

1. Create a Firebase project and register a Web app.
2. In Firebase Authentication, enable the **Email/Password** provider.
3. Create a Cloud Firestore database and a Storage bucket.
4. Copy the Web app configuration into the corresponding `VITE_FIREBASE_*`
   entries in `.env.local`.
5. Publish the contents of `firestore.rules` and `storage.rules` in the
   Firebase console (or deploy with Firebase CLI). Rules require signed-in
   ownership through each record's `userId`; Storage is limited to the caller's
   `users/{uid}/` path and image uploads under 5 MB.
6. Firebase browser API configuration is not a private service credential.
   Never place service-account keys or RAG-agent secrets in `VITE_*` variables.

The app's collections are top-level and owner-scoped:
`users/{userId}`, `gardens/{gardenId}`, `plants/{plantId}`,
`observations/{observationId}`, `compostBatches/{batchId}`,
`feedstockEntries/{entryId}`, `compostObservations/{observationId}`,
`applications/{applicationId}`, `experiments/{experimentId}`, and
`measurements/{measurementId}`.

User-scoped Firestore lists are cached in memory for up to 60 seconds to keep
tab navigation responsive. Changes made in the app update the cache after a
successful write; changes made elsewhere appear after the cache expires or the
page is reloaded.

## Connect your existing RAG agent

1. Follow `backend/rag_agent/README.md` to install dependencies, Ollama models,
   configure the Firebase project ID, and add a rights-cleared biology/compost
   corpus. During local development, `npm run dev` starts the integrated API,
   which verifies Firebase ID tokens and invokes the hybrid retrieval pipeline.
2. For deployment, host the API, Ollama models, and corpus where the backend can
   access them, then set `VITE_BIOSENSE_API_URL` to its HTTPS `/api/ask` URL.

The frontend request includes the Firebase ID token as `Authorization: Bearer
…`. Successful responses contain `answer` and may include source-file
`references`. Client-provided observations are context, not authorization.
The current backend does not retrieve any additional user records itself.

## Deployment

Import the repository into Vercel, configure the same frontend environment
variables in the project settings, and deploy. `vercel.json` sends app routes to
the SPA entry point. Deploy the RAG backend separately and configure its URL and
server-only secrets in its hosting environment.

## Current MVP boundaries

- Firebase browser configuration is in your ignored `.env.local`; Firebase
  Admin credentials and RAG corpus/model requirements must be configured on
  the backend.
- CRUD screens are provided for core garden, compost, observation, and
  experiment workflows; experiment measurements and compost applications have
  typed service foundations but do not yet have dedicated entry screens.
- Compost progress is an elapsed-time visual aid, not a scientific maturity
  prediction.
- Plant photos and observations belong to the signed-in Firebase account and
  require Storage rules to be deployed.
- There is no demo account or synthetic sample data.
- The original RAG project's AWS/cloud corpus and ignored Chroma/cache files
  were not copied. Add biology-focused documents to `backend/rag_agent/data/`.
