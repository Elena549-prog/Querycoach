# Query Coach

Query Coach turns a plain-language question about a **sample shop schema** into a BigQuery SQL draft and a short explanation. It is a small learning project built with AngularJS 1.x, Node.js, and Gemini through Google Cloud Vertex AI.

> **Scope:** The app uses a schema written in `server.js`. It does not connect to a real dataset, execute SQL, or access customer data. Always review a generated query before using it.

> **Billing and credentials:** Uploading this source code does not give other people access to your Google Cloud account. The local `.env` file is ignored by Git, and Application Default Credentials are stored outside this project on your computer. The server listens on `127.0.0.1` for local use. Do not deploy this as a public service without adding authentication and request limits: a public endpoint configured with your cloud credentials could generate billable Vertex AI requests.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
cp .env.example .env
npm start
```

Open [http://localhost:3000](http://localhost:3000). The example environment selects `AI_MODE=demo`, which returns a fixed sample response and does not call Google Cloud.

## Use Gemini on Vertex AI

1. In Google Cloud, select a project with billing enabled and the Vertex AI API enabled. Vertex AI usage can incur charges.
2. Authenticate locally with Application Default Credentials:

   ```sh
   gcloud auth application-default login
   ```

3. In your local `.env`, set `AI_MODE=vertex` and replace `GOOGLE_CLOUD_PROJECT` with your project ID. Set `GOOGLE_CLOUD_LOCATION` to a supported location for your project and model.
4. Restart `npm start` and submit a question.

`.env` is ignored by Git. Never commit credentials, access tokens, or your local `.env` file.

## How it works

1. `public/angular_js.html` provides the page structure and binds the form to the AngularJS controller.
2. `public/app.js` keeps the page state (question, loading, errors, SQL, and explanation) and sends the question to `/api/coach`.
3. `server.js` validates the request. In Vertex mode it sends the question to Gemini, provides the sample schema, and returns a SQL draft and explanation. In demo mode it returns a fixed example.
4. The `<style>` block in `public/angular_js.html` styles the responsive interface.

The app asks Gemini to use the schema lookup tool and only accepts a read-only `SELECT` draft referencing `sample_shop.orders`. It does not run the SQL.

## Learning goals

- AngularJS data binding, controller-as syntax, directives, and `$http`
- A Node.js HTTP server and a frontend-to-backend JSON request
- Calling a hosted generative AI model from a backend
- Keeping cloud configuration out of browser code

AngularJS is a legacy framework; it is used here intentionally as a learning exercise for roles that ask for AngularJS experience.
