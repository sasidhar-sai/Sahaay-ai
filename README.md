<p align="center">
  <img src="sahaay-ai-banner.png" width="100%" alt="Sahaay AI Project Banner">
</p>
# 🇮🇳 Sahaay AI
<p align="center">
  <img src="https://img.shields.io/badge/Framework-Next.js-black?logo=next.js" />
  <img src="https://img.shields.io/badge/Language-TypeScript-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-purple" />
  <img src="https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel" />
  <img src="https://img.shields.io/badge/Tests-73%20Passing-brightgreen" />
</p>

### AI-Powered Government Welfare Scheme Discovery & Eligibility Matching Platform

\<p align="center">
&#x20; \<strong>Making Government Welfare Schemes Easier to Discover, Understand, and Access.\</strong>
\</p>

\<p align="center">
&#x20; \<a href="[https://sahaay-ai-bay.vercel.app/](https://sahaay-ai-bay.vercel.app/)">🌐 Live Demo\</a> •
&#x20; \<a href="[https://github.com/sasidhar-sai/Sahaay-ai](https://github.com/sasidhar-sai/Sahaay-ai)">💻 GitHub Repository\</a>
\</p>

---

## 🚀 Project Overview

Sahaay AI is an AI-powered welfare scheme discovery and eligibility matching platform designed to help Indian citizens discover government welfare schemes that may be relevant to their personal circumstances.

Many citizens are unaware of the government benefits and welfare programmes available to them. Finding relevant schemes often requires navigating multiple government portals, understanding complicated eligibility criteria, and identifying the documents required to apply.

Sahaay AI simplifies this process through a combination of deterministic eligibility filtering and Generative AI.

**Our core principle:**

> Rules determine eligibility. AI explains and personalizes.

The platform evaluates user-provided profile information against predefined scheme eligibility criteria and uses Google Gemini to generate contextual explanations for potentially relevant schemes.

---

## 🎯 Problem Statement

India has numerous government welfare schemes intended to support farmers, students, women, senior citizens, and economically disadvantaged communities.

However, citizens face several challenges:

- Lack of awareness about available government schemes.
- Difficulty understanding eligibility requirements.
- Fragmented information across government websites.
- Confusing application requirements and documentation.
- Difficulty identifying schemes relevant to individual circumstances.

These challenges can prevent eligible citizens from discovering benefits that may be available to them.

## 💡 Our Solution

Sahaay AI provides a centralized platform where citizens can:

1. Enter their basic demographic and socioeconomic information.
2. Evaluate their profile against predefined scheme eligibility rules.
3. Discover schemes that pass the deterministic eligibility filters.
4. Receive AI-generated explanations of potentially relevant schemes.
5. Understand scheme benefits, eligibility considerations, and required documents.
6. Access official government sources for further verification.

The platform aims to make welfare scheme discovery more accessible, understandable, and transparent.

---

## ✨ Key Features

### 1. Personalized Scheme Discovery

Evaluate a citizen's profile against a collection of government welfare schemes.

### 2. Deterministic Eligibility Filtering

Apply predefined eligibility conditions before passing candidate schemes to the AI engine.

### 3. Gemini-Powered Explanations

Use Google Gemini to generate contextual explanations and personalized insights for eligible scheme candidates.

### 4. Two-Engine Evaluation Architecture

Separate eligibility evaluation from AI-generated contextual explanations.

### 5. Dynamic Evaluation Dashboard

Display the number of schemes evaluated, schemes passing deterministic rules, excluded schemes, and candidates passed to AI.

### 6. Demo Personas

Provide predefined demonstration profiles to help reviewers and judges quickly explore different user scenarios.

### 7. Multilingual Interface

Support English and Hindi interface experiences.

### 8. Scheme Information

Present relevant scheme information, benefits, eligibility considerations, required documents, and official sources.

### 9. Privacy-Conscious Design

Avoid requiring unnecessary personally identifiable information for the scheme-matching workflow.

### 10. Responsive Interface

Provide an accessible interface across different screen sizes.

---

## 🏗️ Two-Engine Architecture

One of the central design decisions behind Sahaay AI is separating deterministic eligibility evaluation from Generative AI.

### Engine 1: Deterministic Eligibility

The first engine evaluates predefined scheme eligibility conditions against the user's profile.

Its responsibilities include:

- Evaluating scheme-specific eligibility conditions.
- Filtering out schemes that fail hard eligibility rules.
- Identifying eligible scheme candidates.
- Passing eligible candidates to the second engine.

The eligibility decision is based on predefined rules rather than an AI-generated assumption.

### Engine 2: Generative Intelligence

The second engine uses Google Gemini to provide contextual explanations and personalization.

Its responsibilities include:

- Explaining why a scheme may be relevant.
- Generating personalized scheme insights.
- Making scheme information easier to understand.
- Providing contextual explanations based on the available profile information.

If Gemini generation fails or produces invalid output, the system can use deterministic fallback explanations.

### Architecture Flow

```text
          USER PROFILE
               |
               v
    +------------------------+
    |       ENGINE 1         |
    | Deterministic Eligibility |
    +------------------------+
               |
               v
    +------------------------+
    | Eligibility Filtering  |
    +------------------------+
               |
        +------+------+
        |             |
        v             v
   Eligible       Excluded
   Candidates     Schemes
        |
        v
    +------------------------+
    |       ENGINE 2         |
    |   Google Gemini AI     |
    +------------------------+
               |
               v
    +------------------------+
    | Personalized Scheme    |
    | Explanations            |
    +------------------------+
               |
               v
    +------------------------+
    |   RESULTS DASHBOARD    |
    +------------------------+
```

**Important architectural distinction:**

- Deterministic rules handle predefined eligibility filtering.
- Gemini handles contextual explanations and personalization.
- AI does not independently determine statutory eligibility.
- Final eligibility and approval remain the responsibility of the relevant government authority.

---

## ⚙️ Technology Stack

| Category                | Technologies               |
| ----------------------- | -------------------------- |
| Frontend                | Next.js, React, TypeScript |
| Styling                 | Tailwind CSS               |
| Backend                 | Next.js API Routes         |
| Artificial Intelligence | Google Gemini API          |
| AI Integration          | Google GenAI SDK           |
| Testing                 | Vitest                     |
| Development             | Node.js, npm               |
| Version Control         | Git, GitHub                |
| Deployment              | Vercel                     |

---

## 🔄 How Sahaay AI Works

**Step 1: User Profile**

The citizen provides relevant information such as:

- Occupation
- State
- Annual income
- Location category
- Social category
- Household and other relevant eligibility details

**Step 2: Eligibility Evaluation**

The deterministic engine evaluates the profile against predefined scheme conditions.

**Step 3: Candidate Filtering**

Schemes that pass the configured eligibility rules are selected for further contextual analysis.

**Step 4: AI Contextualization**

Google Gemini generates explanations and personalized insights for candidate schemes.

**Step 5: Results Dashboard**

The user receives a structured view of potentially relevant schemes, including their benefits, eligibility considerations, and supporting information.

**Step 6: Official Verification**

Users can refer to official government sources to verify current scheme requirements and application procedures.

---

## 🖥️ Live Application

Try the deployed application:

### [🌐 Open Sahaay AI](https://sahaay-ai-bay.vercel.app/)

Explore the demo personas, complete the eligibility evaluation, and view the results dashboard.

---

## 🛠️ Run Locally

Follow these instructions to run Sahaay AI on your local machine.

### Prerequisites

Install the following:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/sasidhar-sai/Sahaay-ai.git
```

### 2. Navigate to the Project

```bash
cd Sahaay-ai
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a file named `.env.local` in the root directory.

Add:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Replace `your_gemini_api_key` with your own Google Gemini API key.

Obtain an API key through Google AI Studio:

[https://aistudio.google.com/](https://aistudio.google.com/)

**Security:** Never commit `.env.local` or expose your API key in frontend code or public repositories.

### 5. Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The application should now be running locally.

---

## 🧪 Testing

Sahaay AI includes automated tests covering important application functionality.

Run the test suite:

```bash
npm test -- --run
```

Run the production build:

```bash
npm run build
```

The project has been verified with:

- 10 passing test files.
- 73 passing tests.
- Successful Next.js production build.

---

## 🔐 Privacy and Security

Privacy and security are important considerations in Sahaay AI.

The project follows these design principles:

- Gemini API credentials are accessed server-side.
- API keys are not exposed through public frontend environment variables.
- Environment files containing secrets are excluded from version control.
- The matching workflow uses profile attributes relevant to scheme evaluation.
- AI-generated explanations are separate from deterministic eligibility filtering.
- Deterministic fallback handling is available when AI generation fails.

---

## ⚠️ Important Disclaimer

Sahaay AI is an informational scheme-discovery and eligibility-matching platform.

The results are based on the profile information provided and the eligibility conditions implemented in the application.

A scheme appearing in the results does not guarantee eligibility, application acceptance, or benefit approval.

Government scheme rules, eligibility requirements, documentation, and application procedures may change.

Users should always verify the latest requirements through the relevant official government authority or scheme portal before applying.

---

## 🔮 Future Improvements

Potential future development areas include:

- Expanding the government scheme database.
- Improving coverage of official government sources.
- Adding additional Indian language support.
- Improving accessibility for users with limited digital literacy.
- Integrating verified application guidance.
- Improving scheme data update and verification workflows.
- Expanding automated testing and evaluation coverage.

---

## 👨‍💻 Project Information

**Project Name:** Sahaay AI

**Category:** AI for Social Impact

**Focus:** Government Welfare Scheme Discovery and Eligibility Matching

**Developer:** K. Sasidhar Sai

**GitHub:** [sasidhar-sai](https://github.com/sasidhar-sai)

**Repository:** [Sahaay AI](https://github.com/sasidhar-sai/Sahaay-ai)

**Live Application:** [sahaay-ai-bay.vercel.app](https://sahaay-ai-bay.vercel.app/)
## 🖥️ Live Application
---
## 📸 Application Screenshots

### 1. Homepage
![Sahaay AI Homepage](screenshots/homepage.png)

### 2. Citizen Profile
![Citizen Profile](screenshots/citizen-profile.png)

### 3. Two-Engine Architecture
![Architecture Pipeline](screenshots/architecture.png)

### 4. Recommended Government Schemes
![Recommended Schemes](screenshots/Recommended%20schemes.png)

### 5. Benefits, Documents and Application Steps
![Benefits, Documents and Application Steps](screenshots/Benefits%2C%20documents%20and%20application%20steps.png)

**Building technology that makes public welfare information easier to access.**

Made with ❤️ for social impact.
