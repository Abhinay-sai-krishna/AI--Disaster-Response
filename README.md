# AI Disaster Response Dashboard

This project is a high-fidelity prototype of a real-time dashboard for disaster response teams, specifically designed for scenarios in rural areas. It leverages the power of the Google Gemini API to instantly analyze and prioritize incoming citizen reports, enabling faster and more effective decision-making.

![AI Disaster Response Dashboard Screenshot](https://i.imgur.com/8aZ2kHw.png)

## Core Features

*   **Live Incident Feed**: Simulates a real-time feed of disaster reports from citizens, covering floods, fires, medical emergencies, and more. New reports are dynamically added to the dashboard.
*   **AI-Powered Prioritization**: With a single click, operators can use the Google Gemini API (`gemini-2.5-flash`) to analyze a report's description. The AI returns a structured response including:
    *   **Severity Level**: `Low`, `Medium`, `High`, or `Critical`.
    *   **Justification**: A brief explanation for the assigned severity.
    *   **Suggested Actions**: A list of concrete, actionable steps for the response team.
*   **Interactive Map Visualization**: All reports are plotted on a dynamic Leaflet map. Key features include:
    *   **Clustering**: Nearby reports are grouped into clusters for better readability at a high level.
    *   **Severity-based Markers**: The color of each report marker instantly communicates its AI-analyzed severity.
    *   **Map Layers**: Switch between Standard, Satellite, and an incident Heatmap view.
*   **Intelligent Task Management**: A complete to-do list for tracking action items.
    *   **One-Click Task Creation**: Add AI-suggested actions directly to the task list with a single click.
    *   **Automatic Prioritization**: Tasks created from AI suggestions are automatically assigned a priority (`High` or `Medium`) based on the source report's severity, ensuring critical actions are addressed first.
    *   Full CRUD (Create, Read, Update, Delete) functionality for tasks, including due dates and priorities.
*   **Resource Tracking**: A dashboard component provides a quick overview of the status of available resources like rescue teams, medical units, and supplies.

## How It Works: The AI Workflow

The core of this application is the seamless integration between the user interface and the Gemini API.

1.  **A new report arrives**: It appears in the "Incoming Reports" feed with an "Analyze with AI" button.
2.  **API Call**: The operator clicks the button. The application sends the raw text description from the report to the Gemini API.
3.  **Structured Prompting**: The request to Gemini is not just the text; it includes a specific prompt asking for analysis and a `responseSchema` that **forces the API to return a structured JSON object**. This is crucial for reliability.
4.  **Structured Response**: The API returns a clean JSON object, for example:
    ```json
    {
      "severity": "Critical",
      "justification": "The report indicates a submerged village with families trapped, posing an immediate threat to life.",
      "suggestedActions": [
        "Deploy rescue boats to rooftops immediately",
        "Alert local evacuation teams"
      ]
    }
    ```
5.  **UI Update**: The application parses this JSON and instantly updates the UI:
    *   The report card is updated with a "Critical" badge and a red border.
    *   The AI's justification is displayed.
    *   Each `suggestedAction` appears with an "Add Task" button.
6.  **Actionable Intelligence**: When the operator clicks "Add Task", a new task is created in the "Action Items" list. Because the report's severity was `Critical`, the new task is automatically assigned a `High` priority, ensuring it gets immediate attention.

## Technology Stack

*   **Frontend**: React with TypeScript, Vite
*   **Styling**: Tailwind CSS
*   **AI Integration**: Google Gemini API (`@google/genai` SDK)
*   **Mapping**: Leaflet & Leaflet.markercluster
*   **State Management**: React Hooks (`useState`, `useEffect`, `useCallback`)
*   **Persistence**: Browser `localStorage` for tasks.

## Running The Project

This prototype is designed to run in an environment where a Google Gemini API key is provided as an environment variable.

1.  **API Key**: Ensure that `process.env.API_KEY` is populated with a valid Google Gemini API key. The application will not function without it.
2.  **Dependencies**: In a standard environment, you would run `npm install` to fetch the required packages like React and `@google/genai`.
3.  **Run**: Use `npm run dev` to start the development server.

## Key Files & Structure

*   `index.tsx`: The entry point for the React application.
*   `App.tsx`: The main application component that manages the state for reports, tasks, and orchestrates the interactions between different components.
*   `services/geminiService.ts`: Contains the core logic for communicating with the Google Gemini API, including the prompt and the JSON response schema.
*   `components/`: A directory containing all the modular React components.
    *   `ReportFeed.tsx` & `ReportCard.tsx`: Manages the list of incoming reports and the display of individual report cards.
    *   `TaskManager.tsx`: The full-featured to-do list component.
    *   `MapVisualization.tsx`: The interactive Leaflet map component.
    *   `Header.tsx`, `ResourceTracker.tsx`, `Icons.tsx`: UI and display components.
*   `types.ts`: Contains all TypeScript type definitions for objects like `Report`, `Task`, and `Resource`.
