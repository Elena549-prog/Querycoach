# Query Coach: learning and interview notes

This is a beginner-friendly review of the questions and discoveries from building Query Coach. It is okay to come back to this in pieces.

## What the project does

Query Coach takes a question in everyday language, such as “Which products brought in the most revenue?”, and asks Gemini to draft a BigQuery SQL query for a small sample shop schema. It also returns a plain-language explanation of the draft.

**Important scope:** the project has no real dataset connected. The sample schema is written in `server.js`. The app drafts SQL; it does not execute SQL or return real sales figures. The result is a proposed query, not an answer calculated from actual data.

## The parts of a web app

| Part | What it does in Query Coach |
| --- | --- |
| HTML | Defines the page structure: headings, question box, buttons, and result area. |
| CSS | Controls appearance: colors, spacing, layout, and how the page fits a phone or computer screen. |
| AngularJS | Runs in the browser and makes the page react to typing, clicks, loading, and responses. |
| Node.js | Runs JavaScript on the computer as the local web server and backend. |
| Gemini on Vertex AI | Receives the question and sample schema and drafts SQL plus an explanation. |

AngularJS is doing more than connecting the frontend to the backend: it manages the page’s interactive behavior. Calling the backend is one of its jobs in this app.

## How one question travels through the app

1. You type in the textarea. `ng-model` keeps the text in `vm.question`.
2. AngularJS updates the character count. An example button can also fill the same question box.
3. Submitting the form calls `vm.submitQuestion()` in `public/app.js`.
4. The `CoachApi` service sends the question as JSON to the local Node server at `/api/coach`.
5. In Vertex mode, `server.js` sends the question and sample schema to Gemini using Google’s Gen AI SDK. Gemini is asked to use a schema lookup tool before it drafts a read-only `SELECT` query.
6. Node sends the SQL and explanation back as JSON. AngularJS puts those values into the page.

Flow in one line:

```text
Question box → AngularJS → Node.js backend → Gemini on Vertex AI → Node.js → AngularJS result
```

## AngularJS: the things I asked about

### What does `ng-app` mean?

`ng-app="queryCoach"` tells AngularJS where this application starts. It does not mean “customer input goes here.” The question box is a separate HTML element inside the app.

### What does `ng-model` do?

In this project, `ng-model="vm.question"` connects the textarea to the `question` value in the controller. When you type, the value updates; when the value is changed in JavaScript, the textarea updates too.

**A correction to my earlier shortcut:** `ng-model` is useful for form controls that have a value, but it is not limited to values that only the user can change. It keeps a form control and a JavaScript value synchronized in both directions. We do not need it on headings or ordinary paragraphs because those are display text, not input controls.

### What does the controller do?

`CoachController` holds the page’s state and actions. For example, it stores the question and loading status, submits the request, and keeps the returned SQL, explanation, and any error. It coordinates what the page does; it is not a tool that watches or logs everything.

`vm` is a common short name for “view model”: the values and functions the HTML can use through the controller.

### What are the AngularJS attributes in the page?

- `ng-submit="vm.submitQuestion()"` calls the controller when the form is submitted.
- `ng-click="vm.useExample(...)"` calls a function when an example prompt is clicked.
- `ng-disabled="vm.isLoading"` disables controls while the request is in progress.
- `ng-if="vm.sql"` includes the SQL result area only when a query exists.
- `{{ vm.sql }}` displays a value from the controller in the page. This is called interpolation.

The example prompt buttons fill the question box. They do not submit a request; you still press “Draft a SQL query.”

### What is a controller versus a service?

The controller handles this page’s state and actions. The `CoachApi` service groups the HTTP request to `/api/coach` so the controller can ask for a draft without containing all the network-request details itself.

### What do HTML tags mean?

- `<textarea>` is a multiline text input. Here, it is where the user enters the data question.
- `<p>` means paragraph. It displays text; it is not a query.
- `<meta charset="utf-8">` tells the browser how the file’s text is encoded. UTF-8 is a widely used way to represent letters, punctuation, and symbols.
- `ng-app` marks the AngularJS app boundary; it is not itself a user input.

## AngularJS, CSS, and the colorful design

AngularJS can cause the page to use a different style—for example, `ng-class` can add a CSS class while something is loading. CSS defines what that class looks like. In this project, the colors and responsive layout are CSS inside a `<style>` block in `public/angular_js.html`; AngularJS handles the form, examples, loading state, and results.

## Node.js, npm, and the terminal

- **Node.js** is a program that runs JavaScript outside the browser. Here it runs `server.js` as the backend.
- **npm** installs and manages JavaScript packages. `npm install` reads `package.json` and installs project dependencies.
- **The Google Gen AI SDK** (`@google/genai`) is a package the Node backend uses to call Google’s generative AI service.
- **A Python virtual environment is not needed** for this Node.js project. Python virtual environments keep Python packages separate; npm and `node_modules` handle packages here.
- **The editor** is where you write and save code files. **The terminal** is where you run commands such as `npm start`.
- **The shell** is the command interpreter in the terminal. On this Mac, the shell is zsh. The `.zshrc` file configures the shell, including command search paths such as `PATH`.
- **`gcloud`** is Google Cloud’s command-line tool. It configures and manages Google Cloud resources and credentials; it is not the Gemini model and it does not run the web page.

## Google Cloud, API, SDK, ADK, and Gemini

- An **API** is the agreed way one program requests something from another program.
- An **SDK** is a set of code libraries that makes it easier for an application to use an API. This project uses Google’s Gen AI SDK from Node.js.
- An **ADK** is an Agent Development Kit: a framework for building and coordinating AI agents. Query Coach uses a Gemini tool/function call, but it does not use Google’s ADK.
- **Vertex AI** is Google Cloud’s managed platform for using AI models. Gemini is hosted by Google; this app’s backend sends a request to that hosted service.
- `gcloud auth application-default login` creates local Application Default Credentials (ADC). Google client libraries can use ADC to authenticate. This is separate from putting a secret key in frontend JavaScript; the app keeps cloud calls on the backend.
- The **location/region** controls which service endpoint handles a cloud request. Available locations can depend on the model and account. A 403 from Vertex means the request reached Google Cloud but access was denied; billing eligibility, service setup, location, or account permissions can be involved.
- Vertex AI usage may cost money. Check the current project billing and model pricing before making many requests.

## Demo mode, Vertex mode, and “explanation”

The app’s `mode` label means which backend path produced the response:

- `demo` returns a fixed example from `server.js`; it does not contact Gemini.
- `vertex` sends the request to Gemini through Vertex AI.

These are app modes, not different Gemini model personalities. The explanation is Gemini’s short, plain-language description of what its SQL draft is intended to calculate. Review both the query and explanation; generated text can be wrong.

## Files to recognize

- `public/angular_js.html` — page structure, AngularJS bindings, and CSS styles.
- `public/app.js` — AngularJS module, `CoachApi` service, controller, example prompts, loading, and error behavior.
- `server.js` — local Node server, sample schema, demo response, Vertex request, and `/api/coach` endpoint.
- `.env` — local settings. It is ignored by Git; do not upload it.
- `.env.example` — safe template showing which settings a developer needs to provide.
- `package.json` and `package-lock.json` — project package information and locked dependency versions.
- `README.md` — project overview and run instructions.
- `.gitignore` — tells Git to skip files such as `.env`, `node_modules`, and `.DS_Store`.

The `public` name is a convention for files the web server serves to the browser. In this project, `server.js` decides which public files can be loaded; it is not a special folder created automatically by Node.js.

## Common problems I encountered

- **“Working…” stays on screen:** the browser is waiting for the backend or Vertex AI. Check the terminal where `npm start` is running for the latest log line.
- **A log says `[Vertex] Request received`:** the browser reached the Node backend. If a later line reports a 403, the problem is with the cloud request or access setup, rather than the button click.
- **“Could not reach the local server”:** the browser could not contact the local Node server. Start it from the project’s main folder with `npm start`.
- **`EADDRINUSE` on port 3000:** another process already uses that port, often because the server is already running in another terminal tab. Do not start a second copy; find the terminal that is running it, stop it with Control+C if needed, then start one copy.
- **The page changed but looks unstyled:** the browser loaded the HTML but did not load its CSS. In this project the CSS is now inside the HTML page, so the local server can serve both together.
- **A harmless-looking npm warning:** warnings about a dependency being deprecated are not the same as a failed install. Read the final install result to see whether npm reports an error or vulnerability.

## Short interview summary

> I built Query Coach, a small learning app that turns a plain-language question into an explainable BigQuery SQL draft. The frontend uses AngularJS 1.x for two-way form binding, controller-managed UI state, and an HTTP request to a Node.js backend. The backend uses Google’s Gen AI SDK to call Gemini on Vertex AI and provides a sample schema through a tool/function call. It returns the SQL and explanation to the browser. The project uses a sample schema and does not execute queries or access a real dataset.

### Quick memory version

```text
HTML = structure     CSS = appearance     AngularJS = browser behavior
Node.js = backend    SDK = client library Gemini/Vertex = hosted AI service
```
