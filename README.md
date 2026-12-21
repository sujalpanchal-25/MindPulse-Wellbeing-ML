<div align="center">

<a href="assets/hero-banner.png" title="Click to view full-resolution banner">
  <img src="assets/hero-banner.png" alt="MindPulse — Student Mental Health & Wellbeing Predictor Banner" width="100%" />
</a>

<br /><br />

<p>
  <img src="https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.13" />
  <img src="https://img.shields.io/badge/FastAPI-0.168-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Scikit--Learn-1.6.1-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white" alt="Scikit-Learn" />
  <img src="https://img.shields.io/badge/Random_Forest-R²_0.8774-2DD4BF?style=for-the-badge" alt="Random Forest R2 0.8774" />
  <img src="https://img.shields.io/badge/Frontend-HTML5_%2F_CSS3_%2F_JS-A78BFA?style=for-the-badge&logo=javascript&logoColor=white" alt="Frontend Stack" />
</p>

<h3>
  A serene, full-stack Machine Learning web application that predicts a student's Mental Wellbeing Score from digital habits, sleep hygiene, academic workload, and stress levels.
</h3>

<p>
  <a href="#-overview">Overview</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-ml-pipeline--benchmarks">ML Benchmarks</a> •
  <a href="#-api-reference">API Reference</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-project-structure">Structure</a>
</p>

</div>

---

## ✨ Overview

**MindPulse** bridges exploratory machine learning with a calm, consumer-grade web experience. Built on survey data from **5,000 students** across **111 countries** and **12 social media platforms**, it predicts a continuous `Mental_Health_Score` (observed range `3.6 – 9.4`, dataset mean `6.23`) using a unified Scikit-Learn `Pipeline` served in real time by **FastAPI**.

Instead of a bare form, the frontend check-in studio provides:
- **3-Step Guided Check-In** — Demographics (`Age`, `Gender`, `Country`, `Academic_Level`), Digital Habits (`Most_Used_Platform`, `Purpose_Of_Use`, `Avg_Daily_Usage_Hours`, `Daily_Unlocks`), and Daily Lifestyle (`Sleep_Hours_Per_Night`, `Study_Hours`, `Physical_Activity_Hours`, `Stress_Level`).
- **One-Click Sample Routines** — Instantly test **Rested & Balanced**, **Everyday Student**, and **Heavy Screen Week** presets.
- **24-Hour Routine Balance Bar** — Live visual allocation of sleep, study, social screen time, physical movement, and remaining free hours.
- **Animated SVG Score Gauge & Cohort Benchmarking** — Smoothly animates the predicted `/10` score, maps it to wellbeing tiers (**Thriving**, **Balanced**, **Could Use a Reset**, **Needs Extra Care**), and computes student cohort percentiles from empirical quantiles (`N = 4,998`).
- **5-Axis Habit Balance Radar & Personalized Insights** — Compares the user's routine against **Rested Students** and the **Typical Student** baseline across *Less Screen*, *Quality Sleep*, *Fewer Checks*, *Study Focus*, and *Movement*.
- **Dual Dark / Light Theme & Local History** — Persists theme choice (`mindpulse_theme`) and up to 12 recent check-ins (`mindpulse_history`) in `localStorage` for instant comparison and reload.

> [!NOTE]
> All UI typography uses **Space Grotesk** for display headings and **Plus Jakarta Sans** for clean, readable interface copy, paired with **JetBrains Mono** in technical documentation visuals.

---

## 🏛️ Architecture

MindPulse is structured into four cleanly separated layers: **Client Check-In Studio**, **FastAPI Validation & Inference Service**, **Unified Scikit-Learn Pipeline**, and the **Offline Training & Serialization Workflow**.

<div align="center">
  <a href="assets/architecture.png" title="Click to inspect full-resolution System & ML Architecture diagram">
    <img src="assets/architecture.png" alt="MindPulse End-to-End System and ML Pipeline Architecture" width="100%" />
  </a>
  <p><sub><i>Click the diagram above to open the high-resolution architecture blueprint.</i></sub></p>
</div>

<details>
<summary><b>🔀 View Interactive Mermaid Dataflow Graph</b></summary>

```mermaid
flowchart LR
    subgraph Client["01 · Client Check-In Studio (index.html · app.js · styles.css)"]
        UI["3-Step Habit Form\n+ Sample Presets"]
        Viz["SVG Score Gauge · 5-Axis Radar\nInsights · LocalStorage History"]
    end

    subgraph API["02 · FastAPI Server (main.py · Uvicorn :8000)"]
        Health["GET /\nService Readiness Ping"]
        Val["POST /predict\nPydantic v2 Schema Validation"]
        Feat["Runtime Feature Mapper\nCountry → Grouped_country"]
    end

    subgraph Pipeline["03 · Scikit-Learn Pipeline (Mental_Health_Model.pkl)"]
        direction TB
        CT["ColumnTransformer ('preprocesser')"]
        B1["skew_pipeline\nStudy_Hours → log1p → StandardScaler"]
        B2["plain_numeric\nAge, Usage, Unlocks, Activity, Sleep → StandardScaler"]
        B3["ordinal\nStress_Level → OrdinalEncoder (Low → Very High)"]
        B4["nomial\nGender, Level, Platform, Purpose, Grouped_country → OneHotEncoder"]
        RF["RandomForestRegressor ('random forest')\n100 Trees · MSE Criterion"]
        CT --> B1 & B2 & B3 & B4 --> RF
    end

    subgraph Offline["04 · Offline Training (ML_Project_Prac.ipynb)"]
        CSV["Student Social Media And\nMental Health Impact.csv\n(5,000 × 13 → 4,998 clean)"]
        Split["70/30 Split + Benchmark\njoblib.dump()"]
        CSV --> Split
    end

    UI -->|JSON Payload| Val
    UI -.->|Startup Check| Health
    Val --> Feat -->|1-Row DataFrame| CT
    RF -->|Predicted Score| Viz
    Split -.->|Artifacts| Pipeline
```

</details>

### Architectural Layer Breakdown

| Layer | Files | Responsibilities |
| :--- | :--- | :--- |
| **Client UI** | `index.html`, `styles.css`, `app.js` | Captures 12 lifestyle/screen features, renders 24h budget bar, calls `/predict`, animates SVG score gauge & 5-axis radar, manages Dark/Light theme & check-in history. |
| **API Gateway** | `main.py` | Exposes `GET /` and `POST /predict` via FastAPI + CORS middleware, enforces numeric bounds and `Literal` enums with Pydantic (`predict_data`), derives `Grouped_country`, and invokes the pickled pipeline. |
| **ML Pipeline** | `Mental_Health_Model.pkl` | Combines heterogeneous `ColumnTransformer` preprocessing (`log1p`, `StandardScaler`, `OrdinalEncoder`, `OneHotEncoder`) with `RandomForestRegressor` in a single leak-free artifact. |
| **Training Lab** | `ML_Project_Prac.ipynb`, `ML_Project.ipynb` | Performs EDA, deduplication (`4,998` rows), negative-value clipping, country cardinality reduction (`111` → `11` groups), model comparison, and `joblib` export. |

---

## 📸 Screenshots

All screenshots below were captured directly from the running **MindPulse** application connected to the live FastAPI + Random Forest inference server (`Service Ready`). **Click any screenshot to view it at full resolution.**

<table align="center">
  <tr>
    <td width="50%" align="center">
      <a href="assets/screenshots/01-hero-checkin-dark.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/01-hero-checkin-dark.png" alt="MindPulse Hero and Profile Check-In in Dark Mode" width="100%" />
      </a>
      <br />
      <b>1. Hero Strip & Profile Check-In (Dark Mode)</b><br />
      <sub>Serene dark-navy theme, live <code>Service Ready</code> status badge, one-click routine presets, and Step 1 demographics.</sub>
    </td>
    <td width="50%" align="center">
      <a href="assets/screenshots/06-digital-habits-dark.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/06-digital-habits-dark.png" alt="Step 2 Digital Habits and Platform Selector in Dark Mode" width="100%" />
      </a>
      <br />
      <b>2. Digital Habits & 12 Social Platforms (Dark Mode)</b><br />
      <sub>Interactive cards for 12 supported platforms, primary usage purpose, daily screen-time zone tag, and waking-hour phone check rate.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="assets/screenshots/04-daily-lifestyle-light.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/04-daily-lifestyle-light.png" alt="Step 3 Daily Lifestyle and 24-Hour Routine Balance in Light Mode" width="100%" />
      </a>
      <br />
      <b>3. Daily Lifestyle & 24h Routine Balance (Light Mode)</b><br />
      <sub>Crisp light appearance showcasing sleep, study, movement sliders, stacked 24-hour time allocation bar, and stress selector.</sub>
    </td>
    <td width="50%" align="center">
      <a href="assets/screenshots/02-wellbeing-score-dark.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/02-wellbeing-score-dark.png" alt="Wellbeing Score Circular Gauge Showing 8.52 Thriving" width="100%" />
      </a>
      <br />
      <b>4. Live Prediction Gauge — 8.52 / 10 (Thriving)</b><br />
      <sub>Real-time Random Forest prediction for the <i>Rested & Balanced</i> preset: <code>Top 6%</code> cohort rank and <code>+2.29 above typical</code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="assets/screenshots/03-habit-radar-insights-dark.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/03-habit-radar-insights-dark.png" alt="5-Axis Habit Balance Radar Chart and Personalized Insights" width="100%" />
      </a>
      <br />
      <b>5. 5-Axis Habit Balance Radar & Insights (Dark Mode)</b><br />
      <sub>SVG radar comparing <i>Your Routine</i> against <i>Rested Students</i> and <i>Typical Student</i> across 5 wellbeing pillars.</sub>
    </td>
    <td width="50%" align="center">
      <a href="assets/screenshots/05-insights-history-light.png" title="Click to view full-resolution screenshot">
        <img src="assets/screenshots/05-insights-history-light.png" alt="Wellbeing Insights and Recent Check-Ins History in Light Mode" width="100%" />
      </a>
      <br />
      <b>6. Tailored Insights & Check-In History (Light Mode)</b><br />
      <sub>Actionable habit takeaways paired with clickable history cards (<code>4.14</code> Needs Extra Care, <code>6.25</code> Balanced, <code>8.52</code> Thriving).</sub>
    </td>
  </tr>
</table>

---

## 🧠 ML Pipeline & Benchmarks

### Dataset Summary (`Student Social Media And Mental Health Impact.csv`)
- **Size:** `5,000` raw records across `13` columns (`4,998` records after deduplicating 2 rows, zero missing values).
- **Data Cleaning:** Clipped impossible negative physical activity entries (`-0.4` → `0.0`) via `clip(lower=0)` to preserve valid lifestyle attributes on those rows.
- **Feature Engineering:** Consolidated `111` distinct `Country` values into the **Top 10 countries** plus `"Other"` (`Grouped_country`), avoiding sparse high-dimensional one-hot matrices while retaining geographic signal.
- **Target Distribution (`Mental_Health_Score`):** Range `3.6 – 9.4`, Mean `6.231`, Median `6.1`, Std Dev `1.279`.

### Feature Transformation (`ColumnTransformer`)

| Pipeline Branch | Input Feature(s) | Transformations Applied |
| :--- | :--- | :--- |
| `skew_pipeline` | `Study_Hours` | `FunctionTransformer(np.log1p)` → `StandardScaler()` |
| `plain_numeric` | `Age`, `Avg_Daily_Usage_Hours`, `Daily_Unlocks`, `Physical_Activity_Hours`, `Sleep_Hours_Per_Night` | `StandardScaler()` |
| `ordinal` | `Stress_Level` | `OrdinalEncoder` ordered `Low < Medium < High < Very High` |
| `nomial` | `Gender`, `Academic_Level`, `Most_Used_Platform`, `Purpose_Of_Use`, `Grouped_country` | `OneHotEncoder(handle_unknown='ignore')` |

### Model Comparison (70 / 30 Holdout Split, `random_state=42`)

| Model | Train R² | Test R² | Test MAE | Test RMSE | Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Linear Regression (Baseline)** | `0.7237` | `0.7398` | `0.5362` | `0.6760` | Baseline |
| **Random Forest (Tuned · 5-Fold RandomizedSearchCV)** | `0.9681` | `0.8720` | `0.3584` | `0.4741` | Evaluated |
| **Random Forest (Default · 100 Trees)** | `0.9807` | **`0.8774`** | **`0.3468`** | **`0.4640`** | **Deployed (`Mental_Health_Model.pkl`)** |

> [!TIP]
> The default **Random Forest Regressor** achieved the strongest generalization on the unseen holdout set (**R² = 0.8774**, explaining ~87.7% of score variance with an average error of ±0.35 points on a 10-point scale) and was serialized together with the `ColumnTransformer` via `joblib.dump()` so inference never drifts from training preprocessing.

---

## 🔌 API Reference

The FastAPI backend (`main.py`) validates all payloads via Pydantic before constructing the feature `DataFrame` and invoking `Mental_Health_Model.pkl`.

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/` | Health check endpoint returning `["Welcome to Mental Health Score Prediction System"]` |
| `POST` | `/predict` | Validates student metrics and returns `{"predicted_mental_health_score": <float>}` |
| `GET` | `/docs` | Interactive Swagger UI auto-generated by FastAPI |

<details>
<summary><b>📄 Sample Request & Response (<code>POST /predict</code>)</b></summary>

**Request Body (`application/json`):**
```json
{
  "Age": 22,
  "Gender": "Female",
  "Country": "Canada",
  "Academic_Level": "Undergraduate",
  "Most_Used_Platform": "YouTube",
  "Purpose_Of_Use": "Education",
  "Avg_Daily_Usage_Hours": 2.4,
  "Daily_Unlocks": 111,
  "Study_Hours": 5.1,
  "Physical_Activity_Hours": 2.3,
  "Sleep_Hours_Per_Night": 8.7,
  "Stress_Level": "Low"
}
```

**Response (`200 OK`):**
```json
{
  "predicted_mental_health_score": 8.52
}
```

**cURL Example:**
```bash
curl -X POST "http://127.0.0.1:8000/predict" \
  -H "Content-Type: application/json" \
  -d '{"Age":22,"Gender":"Female","Country":"Canada","Academic_Level":"Undergraduate","Most_Used_Platform":"YouTube","Purpose_Of_Use":"Education","Avg_Daily_Usage_Hours":2.4,"Daily_Unlocks":111,"Study_Hours":5.1,"Physical_Activity_Hours":2.3,"Sleep_Hours_Per_Night":8.7,"Stress_Level":"Low"}'
```

</details>

---

## 🚀 Quick Start

### 1. Prerequisites
- Python **3.10+** (tested with **Python 3.13** and `scikit-learn==1.6.1`)

### 2. Clone & Install Dependencies
```bash
# Create and activate a virtual environment
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1

# macOS / Linux
source venv/bin/activate

# Install pinned dependencies
pip install -r requirements.txt
```

### 3. Start the FastAPI Inference Backend
```bash
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
Verify the API is live at `http://127.0.0.1:8000/` or explore Swagger docs at `http://127.0.0.1:8000/docs`.

### 4. Launch the Frontend Studio
Open a second terminal in the project root and serve the static web app:
```bash
python -m http.server 5500 --bind 127.0.0.1
```
Then open **[http://127.0.0.1:5500/index.html](http://127.0.0.1:5500/index.html)** in your browser. Once the header pill turns green (**Service Ready**), select a routine preset or adjust sliders and click **Check My Wellbeing Score**.

> [!NOTE]
> If your backend runs on a non-default host or port, update it in the browser console via `localStorage.setItem('mindpulse_api_base', 'http://your-host:port')` and reload.

---

## 📁 Project Structure

```text
16 ML/
├── assets/
│   ├── hero-banner.png                             # Custom README hero banner
│   ├── architecture.png                            # End-to-end system & ML pipeline diagram
│   └── screenshots/                                # Live application UI screenshots
│       ├── 01-hero-checkin-dark.png
│       ├── 02-wellbeing-score-dark.png
│       ├── 03-habit-radar-insights-dark.png
│       ├── 04-daily-lifestyle-light.png
│       ├── 05-insights-history-light.png
│       └── 06-digital-habits-dark.png
├── main.py                                         # FastAPI server, Pydantic schemas & prediction route
├── index.html                                      # MindPulse semantic UI layout
├── styles.css                                      # Dark/Light theme tokens, responsive glassmorphism UI
├── app.js                                          # Interactive form state, SVG gauge, radar & API client
├── Mental_Health_Model.pkl                         # Serialized ColumnTransformer + RandomForestRegressor pipeline
├── ML_Project_Prac.ipynb                           # Primary EDA, preprocessing, benchmark & model export notebook
├── ML_Project.ipynb                                # Companion ML exploration & tuning notebook
├── Student Social Media And Mental Health Impact.csv # 5,000-student survey dataset (13 features)
├── requirements.txt                                # Pinned Python backend & ML dependencies
├── .gitignore                                      # Virtualenv, cache & environment exclusions
└── README.md                                       # Project documentation
```

---

<div align="center">
  <sub>Built with <b>Scikit-Learn</b>, <b>FastAPI</b>, and <b>MindPulse Wellbeing UI</b> • Crafted for calm reflection and transparent ML inference</sub>
</div>
