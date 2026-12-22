# CircuitIQ

CircuitIQ is an AI-powered circuit diagram analyzer. Upload a circuit image to identify components, understand how the circuit works, and review possible design issues.

## MVP goals

- Upload a circuit diagram in a common image format.
- Restrict uploads to supported formats, 10 MB, and 25 megapixels.
- Identify visible components and connections with Gemini Vision.
- Return a structured component inventory and a plain-language explanation.
- Describe visible circuit connections with confidence and image evidence.
- Highlight possible issues with confidence and evidence, and make clear when image quality limits analysis.
- Keep image handling and API credentials on the server; never expose the Gemini key in the browser.

## Proposed architecture

```text
Browser (React + TypeScript)
  -> Python API (FastAPI)
      -> validation and image preprocessing
      -> Gemini Vision adapter
      -> structured analysis validation
  <- typed analysis response
```

The model output will be treated as a hypothesis. The API will validate the response shape and distinguish observed components from inferred connections and possible issues. The first prototype will not claim electrical correctness or replace engineering review.

## Project plan

1. **Foundation:** agree on the MVP contract, document architecture, initialize the application layout, and add configuration and local run instructions.
2. **Upload flow:** implement the upload page, image validation, API endpoint, and clear loading/error states.
3. **AI analysis:** add a Gemini Vision adapter with prompt versioning and a typed response schema for components, connections, explanation, and concerns.
4. **Results:** show the uploaded diagram, component inventory, explanation, and possible issues with uncertainty labels.
5. **Hardening:** add focused checks for upload validation and response parsing, improve error handling, and document deployment configuration.

Each project change should be committed and pushed to this repository. Keep secrets in environment variables and out of Git.

## Initial stack proposal

- Frontend: React, TypeScript, Vite
- Backend: Python, FastAPI, Pydantic
- Vision model: Gemini Vision through a server-side adapter
- Tests: pytest for API behavior; frontend checks added with the UI foundation

Exact framework and model package versions will be selected when implementation starts.

## Run locally

On Windows, run `setup.bat` once to install dependencies, add your Gemini key to `backend/.env`, then run `start-circuitiq.bat` to open the API and web app in separate windows.

You can also start each service separately with `start-backend.bat` and `start-frontend.bat`.

Start the API from the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

In another terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

The API health endpoint is available at `http://localhost:8000/api/health`; FastAPI docs are at `http://localhost:8000/docs`.

To enable Gemini analysis, copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`. The backend loads this file automatically when started from the `backend` directory. Optionally copy `frontend/.env.example` to `frontend/.env` to configure `VITE_API_BASE_URL`. Keep the Gemini key private and never put it in frontend code or commit it.

On Windows PowerShell, create the local environment files with:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```
